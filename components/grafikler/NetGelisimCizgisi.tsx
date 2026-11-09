import { kisaTarih, net, tamSayi } from "@/lib/format";

export type NetNokta = {
  examId: string;
  ad: string;
  tarih: Date | string;
  toplamNet: number;
  buDeneme?: boolean;
};

export function NetGelisimCizgisi({
  denemeler,
  baslik,
  bosYazi,
}: {
  denemeler: NetNokta[];
  baslik?: string;
  bosYazi?: string;
}) {
  if (denemeler.length === 0) {
    return (
      <p className="mt-2 text-[13px] text-slate-600">
        {bosYazi ?? "Bu türde henüz deneme yok."}
      </p>
    );
  }

  const netler = denemeler.map((deneme) => deneme.toplamNet);
  const min = Math.min(...netler);
  const max = Math.max(...netler);
  const pay = max === min ? 5 : (max - min) * 0.18;
  const alt = min - pay;
  const ust = max + pay;
  const genislik = 640;
  const yukseklik = 280;
  const sol = 48;
  const sag = 18;
  const ustBosluk = 32;
  const altBosluk = 36;
  const icGenislik = genislik - sol - sag;
  const icYukseklik = yukseklik - ustBosluk - altBosluk;
  const x = (index: number) =>
    denemeler.length === 1
      ? sol + icGenislik / 2
      : sol + (index / (denemeler.length - 1)) * icGenislik;
  const y = (deger: number) =>
    ustBosluk + icYukseklik - ((deger - alt) / (ust - alt)) * icYukseklik;
  const yol =
    denemeler.length > 1
      ? denemeler
          .map(
            (deneme, index) =>
              `${index === 0 ? "M" : "L"}${x(index).toFixed(1)} ${y(deneme.toplamNet).toFixed(1)}`,
          )
          .join(" ")
      : null;
  const araCizgiler = [0.25, 0.5, 0.75].map((oran) => ustBosluk + icYukseklik * (1 - oran));

  return (
    <div>
      {baslik ? <p className="text-[13px] font-semibold text-slate-900">{baslik}</p> : null}
      <svg
        viewBox={`0 0 ${genislik} ${yukseklik}`}
        className="karne-renk mt-1 min-h-[240px] w-full"
        role="img"
        aria-label={
          baslik
            ? `${baslik}: ${tamSayi(denemeler.length)} denemenin neti`
            : "Deneme netleri çizgisi"
        }
      >
        <line
          x1={sol}
          y1={ustBosluk + icYukseklik}
          x2={sol + icGenislik}
          y2={ustBosluk + icYukseklik}
          stroke="#e2e8f0"
        />
        {araCizgiler.map((cy) => (
          <line key={cy} x1={sol} y1={cy} x2={sol + icGenislik} y2={cy} stroke="#f1f5f9" />
        ))}
        <text x={sol - 8} y={y(ust) + 4} textAnchor="end" className="fill-slate-400" fontSize="12">
          {net(ust)}
        </text>
        <text x={sol - 8} y={y(alt) + 4} textAnchor="end" className="fill-slate-400" fontSize="12">
          {net(alt)}
        </text>
        {yol ? (
          <path
            d={yol}
            fill="none"
            stroke="#4f46e5"
            strokeWidth="2.8"
            strokeLinejoin="round"
            strokeLinecap="round"
          />
        ) : null}
        {denemeler.map((deneme, index) => {
          const vurgu = Boolean(deneme.buDeneme);
          const seyrek = denemeler.length > 7;
          const etiketGoster =
            vurgu ||
            !seyrek ||
            index === 0 ||
            index === denemeler.length - 1 ||
            index % Math.ceil(denemeler.length / 5) === 0;
          return (
            <g key={deneme.examId}>
              <circle
                cx={x(index)}
                cy={y(deneme.toplamNet)}
                r={vurgu ? 7 : 4}
                fill={vurgu ? "#1e1b4b" : "#4f46e5"}
                stroke="#fff"
                strokeWidth={vurgu ? 2 : 1.5}
              />
              {vurgu ? (
                <text
                  x={x(index)}
                  y={y(deneme.toplamNet) - 24}
                  textAnchor="middle"
                  className="fill-indigo-950"
                  fontSize="12"
                  fontWeight="700"
                >
                  Bu deneme
                </text>
              ) : null}
              {etiketGoster ? (
                <>
                  <text
                    x={x(index)}
                    y={y(deneme.toplamNet) - 10}
                    textAnchor="middle"
                    className="fill-slate-800"
                    fontSize="12"
                    fontWeight="600"
                  >
                    {net(deneme.toplamNet)}
                  </text>
                  <text
                    x={x(index)}
                    y={yukseklik - 10}
                    textAnchor="middle"
                    className="fill-slate-500"
                    fontSize="12"
                  >
                    {kisaTarih(deneme.tarih)}
                  </text>
                </>
              ) : null}
            </g>
          );
        })}
      </svg>
    </div>
  );
}
