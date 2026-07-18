import React, { useState, useEffect } from 'react';

export default function ResultsParley() {
  const [resultados, setResultados] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchGameResults = async (sportKey) => {
    const API_KEY = import.meta.env.VITE_ODDS_API_KEY || import.meta.env.ODDS_API_KEY;
    const URL = `https://api.the-odds-api.com/v4/sports/${sportKey}/scores/?apiKey=${API_KEY}&daysFrom=1`;

    try {
      const response = await fetch(URL);

      // Si la respuesta no es 200 (OK), lanzamos un error
      if (!response.ok) {
        throw new Error(`Error en la API: ${response.status}`);
      }

      const data = await response.json();

      // Procesamos la data para que sea más fácil de usar en React
      const processedResults = data.map(game => {
        // Buscamos quién tiene más puntaje
        const home = game.scores?.find(s => s.name === game.home_team);
        const away = game.scores?.find(s => s.name === game.away_team);

        let winner = "Empate / En juego";
        if (game.completed) {
          if (parseInt(home.score) > parseInt(away.score)) winner = game.home_team;
          else if (parseInt(away.score) > parseInt(home.score)) winner = game.away_team;
          else winner = "Draw";
        }

        return {
          id: game.id,
          homeTeam: game.home_team,
          awayTeam: game.away_team,
          homeScore: home?.score || 0,
          awayScore: away?.score || 0,
          isCompleted: game.completed,
          winner: winner
        };
      });

      return processedResults;

    } catch (error) {
      console.error("Hubo un problema con la petición:", error);
      return null;
    }
  };


  useEffect(() => {
    const cargarDatos = async () => {
      const data = await fetchGameResults('soccer_spain_la_liga'); // Ejemplo con La Liga
      if (data) {
        setResultados(data);
      }
      setLoading(false);
    };

    cargarDatos();
  }, []);

  if (loading) return <p>Cargando marcadores...</p>;

  return (
    <div>
      <h3>Resultados Recientes</h3>
      {resultados.map(res => (
        <div key={res.id} style={{ border: '1px solid #ddd', margin: '5px', padding: '10px' }}>
          <strong>{res.homeTeam} {res.homeScore} - {res.awayScore} {res.awayTeam}</strong>
          <p style={{ color: res.isCompleted ? 'green' : 'orange' }}>
            {res.isCompleted ? `Ganador: ${res.winner}` : 'En vivo...'}
          </p>
        </div>
      ))}
    </div>
  );
};
