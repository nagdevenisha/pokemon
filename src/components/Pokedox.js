import React, { useState, useEffect } from 'react';
import { Search, Zap, Shield, Heart, Weight, Ruler, Sparkles } from 'lucide-react';

const PokedexApp = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [pokemon, setPokemon] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [searchHistory, setSearchHistory] = useState([]);

  const API_BASE = 'http://localhost:9090/api';

  const typeColors = {
    normal: '#A8A878', fire: '#F08030', water: '#6890F0',
    electric: '#F8D030', grass: '#78C850', ice: '#98D8D8',
    fighting: '#C03028', poison: '#A040A0', ground: '#E0C068',
    flying: '#A890F0', psychic: '#F85888', bug: '#A8B820',
    rock: '#B8A038', ghost: '#705898', dragon: '#7038F8',
    dark: '#705848', steel: '#B8B8D0', fairy: '#EE99AC'
  };

  const searchPokemon = async (name) => {
    if (!name.trim()) return;
    
    setLoading(true);
    setError('');
    
    try {
      const response = await fetch(`${API_BASE}/pokemon/${name.toLowerCase()}`);
      
      if (!response.ok) {
        throw new Error('Pokémon not found');
      }
      
      const data = await response.json();
      setPokemon(data);
      
      setSearchHistory(prev => {
        const newHistory = [name.toLowerCase(), ...prev.filter(h => h !== name.toLowerCase())];
        return newHistory.slice(0, 5);
      });
    } catch (err) {
      setError(err.message);
      setPokemon(null);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    searchPokemon(searchTerm);
  };

  const handleHistoryClick = (name) => {
    setSearchTerm(name);
    searchPokemon(name);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-purple-50 to-pink-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-6xl mx-auto px-4 py-6">
          <div className="flex items-center gap-3">
            {/* <div className="w-12 h-12 bg-gradient-to-br from-red-500 to-pink-500 rounded-full flex items-center justify-center shadow-lg"> */}
              {/* <Sparkles className="w-6 h-6 text-white" /> */}
              <img src='./pokemon.png' alt="pokemon" className='w-10 h-10'/>
            {/* </div> */}
            <div>
              <h1 className="text-3xl font-bold text-gray-800">PokéMon</h1>
              <p className="text-sm text-gray-500">Search and discover Pokémon</p>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 py-8">
        {/* Search Section */}
        <div className="bg-white rounded-2xl shadow-lg p-6 mb-6">
          <form onSubmit={handleSubmit} className="flex gap-3">
            <div className="flex-1 relative">
              <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Enter Pokémon name (e.g., pikachu, charizard)"
                className="w-full pl-12 pr-4 py-3 border-2 border-gray-200 rounded-xl focus:border-purple-400 focus:outline-none transition-colors"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="px-8 py-3 bg-red-500 text-white font-semibold rounded-xl hover:from-red-600 hover:to-pink-600 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-md hover:shadow-lg"
            >
              {loading ? 'Searching...' : 'Search'}
            </button>
          </form>

          {/* Search History */}
          {searchHistory.length > 0 && (
            <div className="mt-4 pt-4 border-t border-gray-100">
              <p className="text-sm text-gray-500 mb-2">Recent searches:</p>
              <div className="flex flex-wrap gap-2">
                {searchHistory.map((name, idx) => (
                  <button
                    key={idx}
                    onClick={() => handleHistoryClick(name)}
                    className="px-3 py-1 bg-gray-100 text-gray-700 rounded-full text-sm hover:bg-gray-200 transition-colors"
                  >
                    {name}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Error Message */}
        {error && (
          <div className="bg-red-50 border-l-4 border-red-500 p-4 rounded-lg mb-6">
            <p className="text-red-700 font-medium">{error}</p>
            <p className="text-red-600 text-sm mt-1">Try searching for: pikachu, charizard, bulbasaur</p>
          </div>
        )}

        {/* Pokemon Details */}
        {pokemon && (
          <div className="bg-white rounded-2xl shadow-xl overflow-hidden">
            {/* Header Section */}
            <div className="bg-gradient-to-r from-red-500 via-pink-500 to-red-500 p-8 text-white">
              <div className="flex items-start justify-between">
                <div>
                  <h2 className="text-4xl font-bold capitalize mb-2">{pokemon.name}</h2>
                  <p className="text-red-100 text-lg">#{String(pokemon.id).padStart(3, '0')}</p>
                </div>
                <div className="flex gap-2">
                  {pokemon.types.map((type, idx) => (
                    <span
                      key={idx}
                      className="px-4 py-2 rounded-full text-sm font-semibold capitalize shadow-lg"
                      style={{ backgroundColor: typeColors[type.type.name] }}
                    >
                      {type.type.name}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <div className="p-8">
              <div className="grid md:grid-cols-2 gap-8">
                {/* Image Section */}
                <div className="flex flex-col items-center">
                  <div className="w-64 h-64 bg-gradient-to-br from-gray-50 to-gray-100 rounded-3xl flex items-center justify-center shadow-inner mb-4">
                    <img
                      src={pokemon.sprites.other['official-artwork'].front_default || pokemon.sprites.front_default}
                      alt={pokemon.name}
                      className="w-56 h-56 object-contain drop-shadow-2xl"
                    />
                  </div>
                  
                  {/* Physical Stats */}
                  <div className="grid grid-cols-2 gap-4 w-full max-w-xs">
                    <div className="bg-blue-50 rounded-xl p-4 text-center">
                      <Weight className="w-6 h-6 text-blue-500 mx-auto mb-2" />
                      <p className="text-2xl font-bold text-gray-800">{pokemon.weight / 10} kg</p>
                      <p className="text-sm text-gray-600">Weight</p>
                    </div>
                    <div className="bg-green-50 rounded-xl p-4 text-center">
                      <Ruler className="w-6 h-6 text-green-500 mx-auto mb-2" />
                      <p className="text-2xl font-bold text-gray-800">{pokemon.height / 10} m</p>
                      <p className="text-sm text-gray-600">Height</p>
                    </div>
                  </div>
                </div>

                {/* Stats Section */}
                <div>
                  <h3 className="text-2xl font-bold text-gray-800 mb-6 flex items-center gap-2">
                    <Zap className="w-6 h-6 text-yellow-500" />
                    Base Stats
                  </h3>
                  <div className="space-y-4">
                    {pokemon.stats.map((stat, idx) => {
                      const percentage = (stat.base_stat / 255) * 100;
                      const statColors = ['#FF5959', '#F5AC78', '#FAE078', '#9DB7F5', '#A7DB8D', '#FA92B2'];
                      
                      return (
                        <div key={idx}>
                          <div className="flex justify-between mb-2">
                            <span className="text-sm font-semibold text-gray-700 capitalize">
                              {stat.stat.name.replace('-', ' ')}
                            </span>
                            <span className="text-sm font-bold text-gray-800">{stat.base_stat}</span>
                          </div>
                          <div className="w-full bg-gray-200 rounded-full h-3 overflow-hidden">
                            <div
                              className="h-full rounded-full transition-all duration-500 ease-out"
                              style={{
                                width: `${percentage}%`,
                                backgroundColor: statColors[idx % statColors.length]
                              }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Abilities */}
                  <div className="mt-8">
                    <h3 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
                      <Shield className="w-5 h-5 text-red-500" />
                      Abilities
                    </h3>
                    <div className="flex flex-wrap gap-2">
                      {pokemon.abilities.map((ability, idx) => (
                        <span
                          key={idx}
                          className="px-4 py-2 bg-red-100 text-red-700 rounded-lg font-medium capitalize"
                        >
                          {ability.ability.name.replace('-', ' ')}
                          {ability.is_hidden && ' (Hidden)'}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Moves Preview */}
                  <div className="mt-8">
                    <h3 className="text-xl font-bold text-gray-800 mb-4">Sample Moves</h3>
                    <div className="grid grid-cols-2 gap-2">
                      {pokemon.moves.slice(0, 6).map((move, idx) => (
                        <span
                          key={idx}
                          className="px-3 py-2 bg-gray-100 text-gray-700 rounded-lg text-sm text-center capitalize"
                        >
                          {move.move.name.replace('-', ' ')}
                        </span>
                      ))}
                    </div>
                    {pokemon.moves.length > 6 && (
                      <p className="text-sm text-gray-500 mt-2">
                        +{pokemon.moves.length - 6} more moves available
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Initial State */}
        {!pokemon && !loading && !error && (
          <div className="bg-white rounded-2xl shadow-lg p-12 text-center">
            <div className="w-20 h-20 bg-gradient-to-br from-red-400 to-pink-400 rounded-full flex items-center justify-center mx-auto mb-6">
              <Search className="w-10 h-10 text-white" />
            </div>
            <h3 className="text-2xl font-bold text-gray-800 mb-2">Start Your Journey</h3>
            <p className="text-gray-600 mb-6">Search for any Pokémon by name to view its details</p>
            <div className="flex flex-wrap justify-center gap-3">
              {['pikachu', 'charizard', 'mewtwo', 'eevee', 'snorlax'].map((name) => (
                <button
                  key={name}
                  onClick={() => {
                    setSearchTerm(name);
                    searchPokemon(name);
                  }}
                  className="px-4 py-2  bg-red-500 text-white rounded-lg hover:from-red-600 hover:to-pink-600 transition-all shadow-md hover:shadow-lg capitalize"
                >
                  {name}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="text-center py-8 text-gray-500 text-sm">
        <p>Powered by PokéAPI • Built with React</p>
      </div>
    </div>
  );
};

export default PokedexApp;