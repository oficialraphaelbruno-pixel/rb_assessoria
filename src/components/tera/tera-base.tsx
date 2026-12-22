import "@fontsource/dela-gothic-one/latin-400.css";
import "@fontsource/zen-kaku-gothic-new/latin-400.css";
import "@fontsource/zen-kaku-gothic-new/latin-700.css";
import Link from "next/link";
import "./tera.css";

/** Faixa de aviso + navegação entre as partes da proposta. */
export function TeraFaixa({ atual }: { atual: "site" | "painel" }) {
  const a = "underline-offset-4 hover:underline";
  return (
    <div className="bg-black px-4 py-2 text-sm text-white">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-1">
        <p>Proposta da RB para o Tera Sushi. Ainda não está no ar.</p>
        <nav className="flex gap-5" aria-label="Partes da proposta">
          <Link className={a} aria-current={atual === "site" ? "page" : undefined} style={{ fontWeight: atual === "site" ? 700 : 400 }} href="/admin/modelo/tera-sushi">Site do cliente</Link>
          <Link className={a} aria-current={atual === "painel" ? "page" : undefined} style={{ fontWeight: atual === "painel" ? 700 : 400 }} href="/admin/modelo/tera-sushi/painel">Painel do restaurante</Link>
        </nav>
      </div>
    </div>
  );
}

/** Linhas de gordura do salmão, o mesmo desenho do círculo da logo. */
export function Salmao() {
  return (
    <svg className="absolute inset-0 h-full w-full" viewBox="0 0 1200 600" preserveAspectRatio="xMidYMid slice" fill="none" stroke="#fff" strokeWidth="7" aria-hidden>
      {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((i) => (
        <path key={i} d={`M ${-260 + i * 135} 640 C ${-120 + i * 140} 470, ${-60 + i * 128} 260, ${120 + i * 142} -40`} opacity={0.55} />
      ))}
    </svg>
  );
}
