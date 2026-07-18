import { useState } from 'react';

// Custom hook para manejo de selección de draws y draws combination
export const useDrawsSelection = (draws = []) => {
  const [checkedDraws, setCheckedDraws] = useState([]);
  const [checkedDrawsCombination, setCheckedDrawsCombination] = useState([]);
  const [allChecked, setAllChecked] = useState(false);
  const [allCheckedCombination, setAllCheckedCombination] = useState(false);

  // Selección múltiple de draws normales
  const handleCheckAll = () => {
    setAllChecked((prev) => {
      const newAllChecked = !prev;
      if (newAllChecked) {
        // Marcar todos los draws activos
        const allActiveIds = draws.filter(d => d.active === 1).map(d => d.id);
        setCheckedDraws(allActiveIds);
      } else {
        setCheckedDraws([]);
      }
      return newAllChecked;
    });
  };

  // Checkbox individual para draws normales
  const handleCheckboxChange = (drawId) => {
    setCheckedDraws((prevCheckedDraws) => {
      if (prevCheckedDraws.includes(drawId)) {
        return prevCheckedDraws.filter((id) => id !== drawId);
      } else {
        return [...prevCheckedDraws, drawId];
      }
    });
    setAllChecked(false);
  };

  // Selección exclusiva simulando radio en draws combination
  const handleCheckAllCombination = () => {
    setCheckedDrawsCombination([]);
    setAllCheckedCombination(false);
  };

  const handleCheckradioChange = (drawId) => {
    if (drawId != null) {
      setCheckedDrawsCombination([drawId]);
      setAllCheckedCombination(false);
    }
  };

  // Devuelve IDs de draws combination seleccionados y activos
  const getSelectedDrawsCombination = () => {
    return checkedDrawsCombination.filter(id => {
      const draw = draws.find(draw => draw.id === id);
      return draw && draw.active === 1;
    });
  };

  // Devuelve IDs de draws seleccionados y activos (normales)
  const getSelectedDraws = () => {
    if (allChecked) {
      return draws.filter(draw => draw.active === 1).map(draw => draw.id);
    } else {
      return checkedDraws.filter(id => {
        const draw = draws.find(draw => draw.id === id);
        return draw && draw.active === 1;
      });
    }
  };

  // Resultados finales de selección
  const finalSelection = getSelectedDraws();
  const finalSelectionCombination = getSelectedDrawsCombination();

  return {
    checkedDraws,
    setCheckedDraws,
    checkedDrawsCombination,
    setCheckedDrawsCombination,
    allChecked,
    setAllChecked,
    allCheckedCombination,
    setAllCheckedCombination,
    finalSelection,
    finalSelectionCombination,
    handleCheckAll,
    handleCheckAllCombination,
    handleCheckboxChange,
    handleCheckradioChange,
  };
};
