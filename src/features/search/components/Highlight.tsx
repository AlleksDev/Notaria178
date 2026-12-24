import { plain } from '../../books/format';

/** Texto de un documento: el servidor marca lo encontrado con ⟦ y ⟧. */
export const Excerpt = ({ text }: { text: string }) => (
  <>
    {text.split(/⟦|⟧/).map((part, i) => (i % 2 ? <mark key={i}>{part}</mark> : part))}
  </>
);

/** Resalta en un nombre las palabras buscadas, sin importar acentos. */
export const Highlight = ({ text, words }: { text: string; words: string[] }) => {
  // Letra por letra, para que las posiciones coincidan con el texto original.
  const letters = [...text];
  const base = letters.map((c) => plain(c).charAt(0) || c);
  const marked = new Array<boolean>(letters.length).fill(false);
  const joined = base.join('');
  for (const word of words) {
    for (let at = joined.indexOf(word); word && at >= 0; at = joined.indexOf(word, at + 1)) {
      marked.fill(true, at, at + word.length);
    }
  }
  const parts: { text: string; on: boolean }[] = [];
  letters.forEach((c, i) => {
    const last = parts[parts.length - 1];
    if (last && last.on === marked[i]) last.text += c;
    else parts.push({ text: c, on: marked[i] });
  });
  return <>{parts.map((p, i) => (p.on ? <mark key={i}>{p.text}</mark> : p.text))}</>;
};
