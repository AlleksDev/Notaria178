import { useEffect, useState } from 'react';
import { Modal, ErrorNote } from '../../../components/Modal';
import { apiErrorMessage } from '../../../utils/apiError';
import { getSearchPeople, setSearchAccess } from '../api';
import type { SearchPerson } from '../types';

const ROLES: Record<string, string> = { LOCAL_ADMIN: 'Administrador', DRAFTER: 'Proyectista', DATA_ENTRY: 'Capturista' };

/** El notario decide quién puede buscar en todo el archivo. */
export const AccessModal = ({ onClose }: { onClose: () => void }) => {
  const [people, setPeople] = useState<SearchPerson[] | null>(null);
  const [error, setError] = useState('');
  const [savingId, setSavingId] = useState('');

  useEffect(() => {
    getSearchPeople()
      .then(setPeople)
      .catch((err) => {
        setPeople([]);
        setError(apiErrorMessage(err, 'No se pudo cargar la lista.'));
      });
  }, []);

  const change = async (person: SearchPerson, allowed: boolean) => {
    setSavingId(person.id);
    setError('');
    try {
      await setSearchAccess(person.id, allowed);
      setPeople((list) => list?.map((p) => (p.id === person.id ? { ...p, scope: allowed ? 'ALL' : 'OWN' } : p)) ?? null);
    } catch (err) {
      setError(apiErrorMessage(err, 'No se pudo guardar el permiso.'));
    } finally {
      setSavingId('');
    }
  };

  return (
    <Modal title="Quién busca en" word="todo el archivo" onClose={onClose}>
      <p className="mb-5 text-sm text-gray-500">
        Con permiso pueden consultar cualquier expediente, sin cambiarlo. Los testamentos no se incluyen y cada consulta queda en el historial.
      </p>
      <ErrorNote>{error}</ErrorNote>
      {!people ? (
        <p className="py-8 text-center text-sm text-gray-400">Cargando…</p>
      ) : (
        <ul className="divide-y divide-gray-100">
          {people.map((person) => {
            const isOn = person.scope === 'ALL';
            return (
              <li key={person.id} className="flex items-center gap-4 py-3">
                <span className="flex-1 min-w-0">
                  <span className="block text-sm font-semibold text-gray-800 truncate">{person.full_name}</span>
                  <span className="block text-xs text-gray-500">{[ROLES[person.role] ?? person.role, person.branch_name].filter(Boolean).join(' · ')}</span>
                </span>
                {person.scope === 'REQUESTED' ? (
                  <span className="flex gap-2">
                    <button disabled={savingId === person.id} onClick={() => change(person, false)} className="px-3 py-1.5 rounded-lg border border-gray-300 text-sm font-medium text-gray-600 hover:bg-gray-50 disabled:opacity-50">
                      No autorizar
                    </button>
                    <button disabled={savingId === person.id} onClick={() => change(person, true)} className="px-3 py-1.5 rounded-lg bg-primary text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-50">
                      Autorizar
                    </button>
                  </span>
                ) : (
                  <button
                    role="switch"
                    aria-checked={isOn}
                    aria-label={`Permiso de ${person.full_name}`}
                    disabled={savingId === person.id}
                    onClick={() => change(person, !isOn)}
                    className={`relative w-11 h-6 rounded-full transition-colors disabled:opacity-50 ${isOn ? 'bg-primary' : 'bg-gray-300'}`}
                  >
                    <span className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${isOn ? 'translate-x-5' : ''}`} />
                  </button>
                )}
              </li>
            );
          })}
          {people.length === 0 && !error && <li className="py-6 text-center text-sm text-gray-500">Todavía no hay más personas registradas.</li>}
        </ul>
      )}
    </Modal>
  );
};
