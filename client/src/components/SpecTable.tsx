import type { SpecDisplay } from '@arka/shared';

export function SpecTable({ specs, caption }: { specs: SpecDisplay[]; caption?: string }) {
  return (
    <table className="spec-table">
      {caption && <caption className="visually-hidden">{caption}</caption>}
      <tbody>
        {specs.map((s) => (
          <tr key={s.key}>
            <th scope="row">{s.label}</th>
            <td>
              {Array.isArray(s.display) ? (
                <ul>
                  {s.display.map((d) => (
                    <li key={d}>{d}</li>
                  ))}
                </ul>
              ) : s.type === 'URL' ? (
                <a href={s.display} target="_blank" rel="noopener">
                  {s.display}
                </a>
              ) : (
                <span className="whitespace-pre-line">{s.display}</span>
              )}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
