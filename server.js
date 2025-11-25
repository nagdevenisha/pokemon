const express = require('express');
const cors = require('cors');
const axios = require('axios');

const app = express();
const PORT = process.env.PORT || 4000;

// Middleware
app.use(cors());
app.use(express.json());

// Cache implementation
class PokemonCache {
  constructor(maxSize = 100, ttl = 3600000) { // 1 hour TTL
    this.cache = new Map();
    this.maxSize = maxSize;
    this.ttl = ttl;
    this.accessOrder = [];
  }

  get(key) {
    const item = this.cache.get(key);
    
    if (!item) {
      return null;
    }

    // Check if expired
    if (Date.now() - item.timestamp > this.ttl) {
      this.cache.delete(key);
      this.accessOrder = this.accessOrder.filter(k => k !== key);
      return null;
    }

    // Update access order (LRU)
    this.accessOrder = this.accessOrder.filter(k => k !== key);
    this.accessOrder.push(key);

    return item.data;
  }

  set(key, data) {
    // If cache is full, remove least recently used
    if (this.cache.size >= this.maxSize && !this.cache.has(key)) {
      const lruKey = this.accessOrder.shift();
      this.cache.delete(lruKey);
    }

    this.cache.set(key, {
      data,
      timestamp: Date.now()
    });

    // Update access order
    this.accessOrder = this.accessOrder.filter(k => k !== key);
    this.accessOrder.push(key);
  }

  clear() {
    this.cache.clear();
    this.accessOrder = [];
  }

  size() {
    return this.cache.size;
  }

  getStats() {
    return {
      size: this.cache.size,
      maxSize: this.maxSize,
      ttl: this.ttl,
      keys: Array.from(this.cache.keys())
    };
  }
}

// Initialize cache
const pokemonCache = new PokemonCache(100, 3600000); // 100 entries, 1 hour TTL

// Stats tracking
let apiStats = {
  totalRequests: 0,
  cacheHits: 0,
  cacheMisses: 0,
  errors: 0
};

// Base URL for PokeAPI
const POKEAPI_BASE = 'https://pokeapi.co/api/v2';

// Helper function to fetch from PokeAPI
async function fetchFromPokeAPI(endpoint) {
  try {
    const response = await axios.get(`${POKEAPI_BASE}${endpoint}`, {
      timeout: 5000
    });
    return response.data;
  } catch (error) {
    if (error.response) {
      throw new Error(`PokeAPI Error: ${error.response.status} - ${error.response.statusText}`);
    } else if (error.request) {
      throw new Error('Network error: Unable to reach PokeAPI');
    } else {
      throw new Error(`Request error: ${error.message}`);
    }
  }
}

// Routes

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    uptime: process.uptime()
  });
});

// Get cache statistics
app.get('/api/stats', (req, res) => {
  const cacheStats = pokemonCache.getStats();
  const hitRate = apiStats.totalRequests > 0 
    ? ((apiStats.cacheHits / apiStats.totalRequests) * 100).toFixed(2)
    : 0;

  res.json({
    ...apiStats,
    cacheHitRate: `${hitRate}%`,
    cache: {
      currentSize: cacheStats.size,
      maxSize: cacheStats.maxSize,
      ttlMs: cacheStats.ttl
    }
  });
});

// Clear cache endpoint
app.delete('/api/cache', (req, res) => {
  pokemonCache.clear();
  res.json({
    message: 'Cache cleared successfully',
    timestamp: new Date().toISOString()
  });
});

// Get Pokemon by name or ID
app.get('/api/pokemon/:nameOrId', async (req, res) => {
  const { nameOrId } = req.params;
  const cacheKey = nameOrId.toLowerCase();

  apiStats.totalRequests++;

  try {
    // Check cache first
    const cachedData = pokemonCache.get(cacheKey);
    
    if (cachedData) {
      apiStats.cacheHits++;
      return res.json({
        ...cachedData,
        cached: true,
        cacheTimestamp: new Date().toISOString()
      });
    }

    // Cache miss - fetch from API
    apiStats.cacheMisses++;
    
    const pokemonData = await fetchFromPokeAPI(`/pokemon/${cacheKey}`);
    
    // Transform and structure the response
    const structuredData = {
      id: pokemonData.id,
      name: pokemonData.name,
      height: pokemonData.height,
      weight: pokemonData.weight,
      types: pokemonData.types,
      abilities: pokemonData.abilities,
      stats: pokemonData.stats,
      sprites: pokemonData.sprites,
      moves: pokemonData.moves,
      species: pokemonData.species,
      baseExperience: pokemonData.base_experience,
      cached: false,
      fetchedAt: new Date().toISOString()
    };

    // Store in cache
    pokemonCache.set(cacheKey, structuredData);

    res.json(structuredData);

  } catch (error) {
    apiStats.errors++;
    
    if (error.message.includes('404')) {
      return res.status(404).json({
        error: 'Pokemon not found',
        message: `No Pokemon found with name or ID: ${nameOrId}`
      });
    }

    res.status(500).json({
      error: 'Internal server error',
      message: error.message
    });
  }
});

// Get Pokemon species information
app.get('/api/pokemon/:nameOrId/species', async (req, res) => {
  const { nameOrId } = req.params;
  const cacheKey = `species-${nameOrId.toLowerCase()}`;

  apiStats.totalRequests++;

  try {
    // Check cache first
    const cachedData = pokemonCache.get(cacheKey);
    
    if (cachedData) {
      apiStats.cacheHits++;
      return res.json({
        ...cachedData,
        cached: true
      });
    }

    // Fetch species data
    apiStats.cacheMisses++;
    const speciesData = await fetchFromPokeAPI(`/pokemon-species/${nameOrId.toLowerCase()}`);
    
    // Store in cache
    pokemonCache.set(cacheKey, speciesData);

    res.json({
      ...speciesData,
      cached: false
    });

  } catch (error) {
    apiStats.errors++;
    res.status(error.message.includes('404') ? 404 : 500).json({
      error: 'Failed to fetch species data',
      message: error.message
    });
  }
});

// List Pokemon with pagination
app.get('/api/pokemon', async (req, res) => {
  const limit = parseInt(req.query.limit) || 20;
  const offset = parseInt(req.query.offset) || 0;
  
  const cacheKey = `list-${limit}-${offset}`;

  apiStats.totalRequests++;

  try {
    // Check cache
    const cachedData = pokemonCache.get(cacheKey);
    
    if (cachedData) {
      apiStats.cacheHits++;
      return res.json({
        ...cachedData,
        cached: true
      });
    }

    // Fetch from API
    apiStats.cacheMisses++;
    const listData = await fetchFromPokeAPI(`/pokemon?limit=${limit}&offset=${offset}`);
    
    // Cache the result
    pokemonCache.set(cacheKey, listData);

    res.json({
      ...listData,
      cached: false
    });

  } catch (error) {
    apiStats.errors++;
    res.status(500).json({
      error: 'Failed to fetch Pokemon list',
      message: error.message
    });
  }
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err);
  apiStats.errors++;
  
  res.status(500).json({
    error: 'Internal server error',
    message: process.env.NODE_ENV === 'development' ? err.message : 'An unexpected error occurred'
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    error: 'Endpoint not found',
    message: `The endpoint ${req.method} ${req.path} does not exist`
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`
╔════════════════════════════════════════╗
║   Pokédex API Server                   ║
║   Running on http://localhost:${PORT}    ║
╚════════════════════════════════════════╝

Available Endpoints:
  GET  /api/health              - Health check
  GET  /api/stats               - Cache and API statistics
  GET  /api/pokemon             - List Pokemon (with pagination)
  GET  /api/pokemon/:nameOrId   - Get specific Pokemon
  GET  /api/pokemon/:nameOrId/species - Get Pokemon species info
  DELETE /api/cache             - Clear cache

Cache Configuration:
  Max Size: ${pokemonCache.maxSize} entries
  TTL: ${pokemonCache.ttl / 1000 / 60} minutes

Ready to serve requests! 🚀
  `);
});

module.exports = app;