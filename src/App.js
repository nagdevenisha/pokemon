import logo from './logo.svg';
import './App.css';
import { BrowserRouter, Route,Routes } from 'react-router';
import PokedexApp from './components/Pokedox';

function App() {
  return (
     <BrowserRouter>
        <Routes>

            <Route path='/' element={<PokedexApp/>}></Route>
        </Routes>
     </BrowserRouter>
  );
}

export default App;
