
"use client";

import { useEffect, useMemo, useState } from "react";

type Prize = {
  id: string | number;
  nom: string;
  type: string;
  valeur: number | null;
  probabilite: number;
  ordre: number;
};

type ApiResponse = {
  success?: boolean;
  lots?: Prize[];
  lot?: Prize;
  next_spin_at?: string;
  error?: string;
  message?: string;
};

const COLORS = ["#171717", "#b91c1c"];

function getIcon(type: string) {
  switch (type) {
    case "bombe":
      return "💣";
    case "remise":
    case "reduction":
      return "🏷️";
    case "livraison":
      return "🚚";
    case "vehicule":
      return "🚘";
    default:
      return "🎁";
  }
}

function getLabel(prize: Prize) {
  if (prize.type === "bombe") return "BOMBE";

  if (prize.type === "remise" || prize.type === "reduction") {
    return `${prize.valeur ?? 0}% RÉDUCTION`;
  }

  if (prize.type === "livraison") return "LIVRAISON OFFERTE";
  if (prize.type === "vehicule") return "VÉHICULE OFFERT";

  return prize.nom.toUpperCase();
}

export default function PrizeWheel() {
  const [lots, setLots] = useState<Prize[]>([]);
  const [loading, setLoading] = useState(true);
  const [spinning, setSpinning] = useState(false);
  const [rotation, setRotation] = useState(0);
  const [message, setMessage] = useState("");
  const [result, setResult] = useState<Prize | null>(null);
  const [nextSpin, setNextSpin] = useState<string | null>(null);
  const [testLotId, setTestLotId] = useState("");

  const showTestTools = process.env.NODE_ENV !== "production";

  useEffect(() => {
    let cancelled = false;

    async function loadLots() {
      try {
        const response = await fetch("/api/roue", {
          method: "GET",
          cache: "no-store",
        });

        const data = (await response.json()) as ApiResponse;

        if (!response.ok || !data.success || !data.lots) {
          throw new Error(data.error || "Impossible de charger les lots.");
        }

        const activeLots = data.lots
          .filter((lot) => lot.probabilite > 0)
          .sort(
            (a, b) =>
              Number(a.ordre) - Number(b.ordre) ||
              String(a.id).localeCompare(String(b.id))
          );

        if (!cancelled) {
          setLots(activeLots);

          if (activeLots.length > 0) {
            setTestLotId(String(activeLots[0].id));
          }
        }
      } catch (error) {
        if (!cancelled) {
          setMessage(
            error instanceof Error
              ? error.message
              : "Erreur de chargement de la roue."
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadLots();

    return () => {
      cancelled = true;
    };
  }, []);

  const segments = useMemo(() => {
    if (lots.length === 0) return [];

    const angle = 360 / lots.length;

    return lots.map((lot, index) => ({
      lot,
      startAngle: index * angle,
      angle,
      centerAngle: index * angle + angle / 2,
      color: COLORS[index % COLORS.length],
    }));
  }, [lots]);

  const gradient = useMemo(() => {
    if (segments.length === 0) return "#171717";

    return `conic-gradient(${segments
      .map(
        (segment) =>
          `${segment.color} ${segment.startAngle}deg ${segment.startAngle + segment.angle - 1}deg,
           #eab308 ${segment.startAngle + segment.angle - 1}deg ${segment.startAngle + segment.angle}deg`
      )
      .join(", ")})`;
  }, [segments]);

  function animateToPrize(
    prize: Prize,
    isTest: boolean,
    nextSpinValue?: string | null
  ) {
    const segment = segments.find(
      (item) => String(item.lot.id) === String(prize.id)
    );

    if (!segment) {
      setMessage("Le lot reçu ne correspond à aucune case.");
      setSpinning(false);
      return;
    }

    const targetAngle = 360 - segment.centerAngle;
    const extraRotation = 360 * 6 + targetAngle - (rotation % 360);

    setRotation((previous) => previous + extraRotation);

    window.setTimeout(() => {
      setResult(prize);
      setNextSpin(isTest ? null : nextSpinValue || null);

      setMessage(
        isTest
          ? "TEST LOCAL : résultat simulé, aucune participation enregistrée."
          : "Votre participation est enregistrée !"
      );

      setSpinning(false);
    }, 5200);
  }

  async function spinWheel() {
    if (spinning || loading || lots.length === 0) return;

    setMessage("");
    setResult(null);
    setSpinning(true);

    try {
      const response = await fetch("/api/roue", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
      });

      const data = (await response.json()) as ApiResponse;

      if (response.status === 429) {
        setNextSpin(data.next_spin_at || null);

        setMessage(
          data.message ||
            "Vous avez déjà participé. Revenez dans 24 heures !"
        );

        setSpinning(false);
        return;
      }

      if (!response.ok || !data.success || !data.lot) {
        throw new Error(data.error || "Impossible de lancer la roue.");
      }

      const matchingLot = lots.find(
        (lot) => String(lot.id) === String(data.lot?.id)
      );

      if (!matchingLot) {
        throw new Error(
          "Le lot reçu par le serveur ne figure pas sur la roue."
        );
      }

      animateToPrize(matchingLot, false, data.next_spin_at || null);
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Une erreur est survenue."
      );

      setSpinning(false);
    }
  }

  function testSpin() {
    if (!showTestTools || spinning || !testLotId) return;

    const selectedLot = lots.find(
      (lot) => String(lot.id) === testLotId
    );

    if (!selectedLot) {
      setMessage("Choisis une case pour le test.");
      return;
    }

    setMessage("");
    setResult(null);
    setNextSpin(null);
    setSpinning(true);

    animateToPrize(selectedLot, true);
  }

  function formatDate(value: string) {
    return new Date(value).toLocaleString("fr-FR", {
      dateStyle: "long",
      timeStyle: "short",
    });
  }

  return (
    <section className="flex w-full flex-col items-center justify-center bg-transparent p-0 text-white">

      {/* ROUE PLUS PETITE */}
      <div className="relative w-[180px] max-w-full sm:w-[210px]">

        {/* HALO EXTÉRIEUR */}
        <div className="absolute -inset-2 rounded-full border-2 border-yellow-500/70 shadow-[0_0_10px_rgba(250,204,21,0.35)]" />

        {/* FLÈCHE FIXE */}
        <div className="absolute -top-4 left-1/2 z-30 -translate-x-1/2 text-2xl leading-none text-yellow-300 drop-shadow-[0_0_5px_rgba(250,204,21,0.6)]">
          ▼
        </div>

        {/* ROUE */}
        <div
          className="relative aspect-square overflow-hidden rounded-full border-[4px] border-yellow-500/90 shadow-[0_0_15px_rgba(250,204,21,0.35)]"
          style={{
            transform: `rotate(${rotation}deg)`,
            transition: spinning
              ? "transform 5.2s cubic-bezier(0.12, 0.75, 0.12, 1)"
              : "none",
            background: gradient,
          }}
        >
          {/* CASES */}
          {segments.map((segment) => {
            const radians = (segment.centerAngle * Math.PI) / 180;
            const radiusPercent = 33;

            const left = 50 + Math.sin(radians) * radiusPercent;
            const top = 50 - Math.cos(radians) * radiusPercent;

            return (
              <div
                key={String(segment.lot.id)}
                className="absolute z-[2] flex h-[32px] w-[39px] -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center rounded-md border border-yellow-300/90 bg-black/95 px-0.5 text-center shadow-sm sm:h-[36px] sm:w-[44px]"
                style={{
                  left: `${left}%`,
                  top: `${top}%`,
                }}
              >
                <span className="text-xs leading-none sm:text-sm">
                  {getIcon(segment.lot.type)}
                </span>

                <span className="mt-0.5 text-[5px] font-black leading-tight text-white sm:text-[6px]">
                  {getLabel(segment.lot)}
                </span>
              </div>
            );
          })}

          {/* CENTRE MONKEY CAR */}
          <div className="absolute left-1/2 top-1/2 z-20 flex h-[46px] w-[46px] -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-[3px] border-yellow-500 bg-black shadow-[0_0_10px_rgba(250,204,21,0.35)] sm:h-[52px] sm:w-[52px]">
            <span className="text-center text-[8px] font-black leading-tight sm:text-[10px]">
              MONKEY
              <span className="block text-red-500">CAR</span>
            </span>
          </div>
        </div>
      </div>

      {/* BOUTON */}
      <button
        type="button"
        onClick={spinWheel}
        disabled={spinning || loading || lots.length === 0}
        className="mt-4 rounded-lg border border-yellow-500 bg-red-700 px-4 py-2 text-[10px] font-bold tracking-wide shadow-sm transition hover:bg-red-600 disabled:cursor-not-allowed disabled:opacity-60 sm:text-xs"
      >
        {loading
          ? "CHARGEMENT..."
          : spinning
            ? "LA ROUE TOURNE..."
            : "🎯 TOURNER LA ROUE"}
      </button>

      <p className="mt-2 text-center text-[8px] text-white/65">
        1 participation toutes les 24 heures
      </p>

      {/* MODE TEST LOCAL */}
      {showTestTools && !loading && lots.length > 0 && (
        <div className="mt-2 w-full max-w-[230px] rounded-lg border border-yellow-500/40 bg-black/85 p-2">
          <p className="mb-2 text-center text-[8px] font-bold uppercase tracking-wider text-yellow-300">
            Mode test local uniquement
          </p>

          <select
            value={testLotId}
            onChange={(event) => setTestLotId(event.target.value)}
            disabled={spinning}
            className="w-full rounded-md border border-white/20 bg-[#171717] px-2 py-1.5 text-[9px] text-white"
          >
            {lots.map((lot) => (
              <option key={String(lot.id)} value={String(lot.id)}>
                ID {lot.id} — {getLabel(lot)}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={testSpin}
            disabled={spinning}
            className="mt-2 w-full rounded-md border border-yellow-500/80 bg-yellow-500/10 px-2 py-1.5 text-[9px] font-bold text-yellow-300 disabled:opacity-50"
          >
            TESTER CETTE CASE
          </button>

          <p className="mt-1.5 text-center text-[7px] text-white/45">
            Les tests ne sont pas enregistrés dans Supabase.
          </p>
        </div>
      )}

      {/* RÉSULTAT */}
      {message && (
        <div className="mt-3 w-full rounded-lg border border-yellow-500/30 bg-black/85 p-2 text-center">
          <p className="text-[9px] font-bold text-yellow-300">
            {message}
          </p>

          {result && (
            <p className="mt-2 text-[10px] font-black text-white">
              {getIcon(result.type)} {result.nom}
              {result.valeur ? ` : ${result.valeur}` : ""}
            </p>
          )}

          {nextSpin && (
            <p className="mt-2 text-[8px] text-white/60">
              Prochaine participation : {formatDate(nextSpin)}
            </p>
          )}
        </div>
      )}
    </section>
  );
}
