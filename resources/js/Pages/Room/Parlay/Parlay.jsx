import React, { useState, useEffect, useReducer } from 'react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import SecondaryButton from '@/Components/SecondaryButton';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { useTranslation } from '../../../TranslationContext';
import ResultsParley from "./ResultsParley";

const initialState = {
  historyList: [],
  loadingHistory: true,
  message: '',
  filterText: '',
  sectionInfo: 'history',
  isModalOpen: false,
  iconTitleModal: '',
  titleModalCustom: '',
  isModalSupportData: null,
};

function parleyReducer(state, action) {
  switch (action.type) {
    case 'FETCH_START':
      return { ...state, loadingHistory: true };
    case 'FETCH_SUCCESS':
      return { ...state, loadingHistory: false, historyList: action.payload };
    case 'FETCH_ERROR':
      return { ...state, loadingHistory: false, message: action.payload };
    case 'SET_FILTER':
      return { ...state, filterText: action.payload };
    case 'SET_SECTION':
      return { ...state, sectionInfo: action.payload };
    case 'OPEN_MODAL':
      return { ...state, isModalOpen: true, iconTitleModal: action.icon, titleModalCustom: action.title, isModalSupportData: action.data };
    case 'CLOSE_MODAL':
      return { ...state, isModalOpen: false, isModalSupportData: null };
    default:
      return state;
  }
}

export default function Parley() {
  const { t } = useTranslation();
  const [selections, setSelections] = useState([]);
  const [betAmount, setBetAmount] = useState(0);
  const [state, dispatch] = useReducer(parleyReducer, initialState);
  const { historyList, loadingHistory, message, filterText, sectionInfo, isModalOpen, iconTitleModal, titleModalCustom, isModalSupportData } = state;


  const changeOption = (option) => {
    dispatch({ type: 'SET_SECTION', payload: option });
    if(option === 'history') {
      fetchResultParley();
    }
  };

  const addToParley = (game) => {
    if (!selections.find(s => s.id === game.id)) {
      setSelections([...selections, game]);
    }
  };

  const removeSelection = (id) => {
    setSelections(selections.filter(s => s.id !== id));
  };


  const fetchResultParley = () => {
    console.log('Result - parley');
  }


  // Cálculo de la cuota total del parley
  const totalOdds = selections.reduce((acc, curr) => acc * curr.odds, 1).toFixed(2);
  const potentialPayout = (totalOdds * betAmount).toFixed(2);

  const [games, setGames] = useState([]);
  const API_KEY = import.meta.env.VITE_ODDS_API_KEY || import.meta.env.ODDS_API_KEY;

  useEffect(() => {
    // Ejemplo llamando a partidos de la NBA
    fetch(`https://api.the-odds-api.com/v4/sports/upcoming/odds/?apiKey=${API_KEY}&regions=us&markets=h2h`)
      .then(response => response.json())
      .then(data => {
        // Transformamos la data para que encaje en nuestro módulo
        const formattedGames = data.map(game => ({
          id: game.id,
          team: `${game.home_team} vs ${game.away_team}`,
          odds: game.bookmakers[0]?.markets[0]?.outcomes[0]?.price || 1.00
        }));
        setGames(formattedGames);
      })
      .catch(err => console.error("Error al cargar cuotas:", err));
  }, []);

  return (
    <AuthenticatedLayout
      header={
        <h2 className="text-xl font-semibold leading-tight text-gray-800">
          <div className="grid" style={{ gridTemplateColumns: '148px auto' }}>
            <div><FontAwesomeIcon icon="bank" /> {t("Withdrawals")}</div>
            <div className="flex justify-end gap-4 text-blue-700 ms-8">
              <div>
                <SecondaryButton className="flex justify-between" onClick={() => changeOption('history')}><FontAwesomeIcon icon="list-ol" className="lg:me-2" /> <span className="hidden lg:block">{t("Results")}</span></SecondaryButton>
              </div>
              <div>
                <SecondaryButton className="flex justify-between" onClick={() => changeOption('add-withdrawal')}><FontAwesomeIcon icon="plus-circle" className="lg:me-2" /><span className="hidden lg:block">{t("Bet")}</span></SecondaryButton>
              </div>
              <div>
                <SecondaryButton className="flex justify-between" onClick={() => changeOption('account')}><FontAwesomeIcon icon="history" className="lg:me-2" /><span className="hidden lg:block">{t("My plays")}</span></SecondaryButton>
              </div>
            </div>
          </div>
        </h2>
      }
    >
      <div style={{ display: 'flex', gap: '20px', padding: '20px', fontFamily: 'Arial' }}>
      {/* Mercado de Apuestas */}
      <div style={{ flex: 1 }}>
        <h3>Próximos Partidos</h3>
        {games.map(game => (
          <button
            key={game.id}
            onClick={() => addToParley(game)}
            style={{ display: 'block', margin: '10px 0', padding: '10px', cursor: 'pointer' }}
          >
            {game.team} - Cuota: {game.odds}
          </button>
        ))}
      </div>

      {/* Ticket de Parley */}
      <div style={{ flex: 1, border: '2px solid #333', padding: '15px', borderRadius: '8px', backgroundColor: '#f9f9f9' }}>
        <h3>Tu Parley ({selections.length})</h3>
        {selections.map(s => (
          <div key={s.id} style={{ borderBottom: '1px solid #ccc', padding: '5px 0' }}>
            <span>{s.team} ({s.odds})</span>
            <button onClick={() => removeSelection(s.id)} style={{ float: 'right', color: 'red' }}>x</button>
          </div>
        ))}

        <div style={{ marginTop: '20px' }}>
          <p><strong>Cuota Total: {selections.length > 0 ? totalOdds : '0.00'}</strong></p>
          <input
            type="number"
            placeholder="Monto a apostar"
            value={betAmount}
            onChange={(e) => setBetAmount(e.target.value)}
            style={{ width: '100%', padding: '8px', marginBottom: '10px' }}
          />
          <div style={{ backgroundColor: '#e7f3ff', padding: '10px', fontWeight: 'bold' }}>
            Ganancia Potencial: ${potentialPayout}
          </div>
          <button
            disabled={selections.length < 2 || betAmount <= 0}
            style={{ width: '100%', marginTop: '10px', padding: '10px', backgroundColor: 'green', color: 'white' }}
          >
            CONFIRMAR PARLEY
          </button>
        </div>
      </div>

      <ResultsParley />
      </div>
    </AuthenticatedLayout>
  );
};
