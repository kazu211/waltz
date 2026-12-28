import { useData } from '../contexts/data-context';
import { usePersonFilter } from '../contexts/person-filter-context';
import { NavSelect } from './navParts';

/**
 * 使用者の絞り込みを切り替えるプルダウン（全員 + 各メンバー）。
 * 選んだ使用者は usePersonFilter() が持ち、どの画面でも同じ人を指す。
 */
export default function PersonSelect() {
  const { members } = useData();
  const { person, setPerson } = usePersonFilter();

  // マスターから消えた人を選んだままでも、プルダウンに出して選び直せるようにする
  const names = members.map(m => m.name);
  const missing = person !== '' && !names.includes(person);

  return (
    <NavSelect aria-label="使用者" value={person} onChange={e => setPerson(e.target.value)} className="max-w-[9rem]">
      <option value="">全員</option>
      {missing && <option value={person}>{person}</option>}
      {members.map(m => (
        <option key={m.id} value={m.name}>{m.name}</option>
      ))}
    </NavSelect>
  );
}
