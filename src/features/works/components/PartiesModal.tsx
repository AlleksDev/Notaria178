import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { Modal, ModalButtons, ErrorNote } from '../../../components/Modal';
import { fieldInput } from '../../../components/fieldStyles';
import { apiErrorMessage } from '../../../utils/apiError';
import type { Party } from '../../books/types';
import { updateWorkParties } from '../api/worksApi';
import type { WorkDetail } from '../types';

const ROLES = [
  'Vendedor', 'Comprador', 'Otorgante', 'Apoderado', 'Representante legal', 'Donante', 'Donatario',
  'Testador', 'Heredero', 'Albacea', 'Acreedor', 'Deudor', 'Socio', 'Testigo',
];

const COMPANY = /\b(s\.?\s*a\.?|s\.?\s*c\.?|s\.?\s*de\s*r\.?\s*l\.?|a\.?\s*c\.?|c\.?\s*v\.?|sociedad|asociaci[oó]n|inmobiliaria|banco|ayuntamiento)(?=[\s,.]|$)/i;

interface Row {
  first: string;
  last: string;
  role: string;
}

/** Propone nombre y apellidos a partir del cliente; una empresa va completa en el nombre. */
const fromClient = (name: string): Row => {
  const words = name.trim().split(/\s+/);
  if (words.length < 3 || COMPANY.test(name)) return { first: name.trim(), last: '', role: '' };
  return { first: words.slice(0, -2).join(' '), last: words.slice(-2).join(' '), role: '' };
};

const empty: Row = { first: '', last: '', role: '' };

interface PartiesModalProps {
  work: WorkDetail;
  onClose: () => void;
  onSaved: (work: WorkDetail) => void;
}

export const PartiesModal = ({ work, onClose, onSaved }: PartiesModalProps) => {
  const [rows, setRows] = useState<Row[]>(() =>
    work.parties?.length
      ? work.parties.map((p) => ({ first: p.first_names, last: p.last_names ?? '', role: p.role ?? '' }))
      : [fromClient(work.client_name ?? '')]
  );
  const [error, setError] = useState('');
  const [isBusy, setIsBusy] = useState(false);

  const set = (index: number, field: keyof Row, value: string) =>
    setRows(rows.map((row, i) => (i === index ? { ...row, [field]: value } : row)));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const parties: Party[] = [];
    for (const row of rows) {
      const [first, last, role] = [row.first.trim(), row.last.trim(), row.role.trim()];
      if (!first && !last) continue;
      if (!first) {
        setError(`Falta el nombre de ${last}.`);
        return;
      }
      parties.push({ first_names: first, ...(last && { last_names: last }), ...(role && { role }) });
    }
    setIsBusy(true);
    try {
      onSaved(await updateWorkParties(work.id, parties));
    } catch (err) {
      setError(apiErrorMessage(err, 'No se pudieron guardar los comparecientes.'));
      setIsBusy(false);
    }
  };

  return (
    <Modal title="Editar" word="Comparecientes" size="xl" onClose={onClose}>
      <form onSubmit={submit}>
        <p className="mb-5 text-sm text-gray-500">Con los apellidos aparte se arma el índice del libro. En una empresa, deja los apellidos vacíos.</p>
        <ErrorNote>{error}</ErrorNote>
        <datalist id="party-roles">{ROLES.map((r) => <option key={r} value={r} />)}</datalist>
        <ul className="space-y-5">
          {rows.map((row, i) => (
            <li key={i} className="flex items-end gap-4">
              <div className="flex-1 grid grid-cols-1 sm:grid-cols-3 gap-x-5 gap-y-1">
                <input aria-label={`Nombre de la persona ${i + 1}`} value={row.first} onChange={(e) => set(i, 'first', e.target.value)} placeholder="Nombre(s) o empresa" maxLength={150} className={fieldInput} />
                <input aria-label={`Apellidos de la persona ${i + 1}`} value={row.last} onChange={(e) => set(i, 'last', e.target.value)} placeholder="Apellidos" maxLength={150} className={fieldInput} />
                <input aria-label={`Carácter de la persona ${i + 1}`} list="party-roles" value={row.role} onChange={(e) => set(i, 'role', e.target.value)} placeholder="Carácter (vendedor…)" maxLength={80} className={fieldInput} />
              </div>
              <button type="button" onClick={() => setRows(rows.filter((_, j) => j !== i))} aria-label={`Quitar a la persona ${i + 1}`} className="p-2 rounded-md text-gray-400 hover:bg-red-50 hover:text-red-600 transition-colors">
                <Trash2 size={16} />
              </button>
            </li>
          ))}
        </ul>
        <button type="button" onClick={() => setRows([...rows, empty])} className="mt-5 flex items-center gap-2 text-sm font-semibold text-primary hover:underline">
          <Plus size={16} />
          Agregar persona
        </button>
        <ModalButtons onCancel={onClose} submitLabel="Guardar" isBusy={isBusy} />
      </form>
    </Modal>
  );
};
