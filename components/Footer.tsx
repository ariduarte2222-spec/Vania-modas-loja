import { Settings } from "@/lib/types";
import { waLink } from "@/lib/format";
export default function Footer({ s }: { s: Settings }) {
  const wa = s.whatsapp ? waLink(s.whatsapp, "Olá! Gostaria de atendimento da Vânia Modas.") : "#";
  const ig = s.instagram ? "https://www.instagram.com/" + s.instagram.replace("@", "") : "#";
  return (
    <>
      <footer>
        <p><b>VÂNIA MODAS</b> · Pedidos e atendimento pelo WhatsApp</p>
        {s.address && <p>{s.address}</p>}
        {s.hours && <p>{s.hours}</p>}
        {s.delivery_info && <p>{s.delivery_info}</p>}
        <p>{s.whatsapp && <a href={wa} target="_blank" rel="noopener">WhatsApp</a>}{s.instagram && <a href={ig} target="_blank" rel="noopener">Instagram</a>}</p>
        <p>A compra só é confirmada após o atendimento no WhatsApp.</p>
      </footer>
      {s.whatsapp && <a className="wa" href={wa} target="_blank" rel="noopener" aria-label="Falar no WhatsApp">WA</a>}
    </>
  );
}
