"use client";

import { useState, useMemo, useCallback, useEffect, useRef } from "react";
import ubigeoData from "@/data/ubigeo_peru.json";
import { getLocalCentrosPoblados } from "@/data/centros_poblados";
import {
  getRegionesPorUbicacion,
  normalizeDepartamentoCanonico,
  normalizeGeoText,
  TODAS_LAS_REGIONES,
} from "@/data/regiones_eclesiasticas";
import { createClient } from "@/lib/supabase/client";

type UbigeoDepartamento = {
  id: string;
  n: string;
  p: UbigeoProvincia[];
};

type UbigeoProvincia = {
  id: string;
  n: string;
  d: UbigeoDistrito[];
};

type UbigeoDistrito = {
  id: string;
  n: string;
};

const departamentos = ubigeoData as UbigeoDepartamento[];

export type CentroPobladoModo = "catalogo" | "otro" | "sin_datos" | "";

export type TerritorialSelection = {
  departamento: string;
  departamentoId: string;
  provincia: string;
  provinciaId: string;
  distrito: string;
  distritoId: string;
  centroPoblado: string;
  centroPobladoModo: CentroPobladoModo;
  regionEclesiastica: string;
};

type Props = {
  label: string;
  subtitle?: string;
  value?: Partial<TerritorialSelection>;
  onChange: (selection: TerritorialSelection) => void;
};

function resolveInitialIds(value?: Partial<TerritorialSelection>) {
  if (!value) {
    return { deptId: "", provId: "", distId: "" };
  }

  let dept: UbigeoDepartamento | undefined;
  if (value.departamentoId) {
    dept = departamentos.find((d) => d.id === value.departamentoId);
  }
  if (!dept && value.departamento) {
    const targetDept = normalizeGeoText(value.departamento);
    dept = departamentos.find((d) => normalizeGeoText(d.n) === targetDept);
  }

  let prov: UbigeoProvincia | undefined;
  if (dept && value.provinciaId) {
    prov = dept.p.find((p) => p.id === value.provinciaId);
  }
  if (dept && !prov && value.provincia) {
    const targetProv = normalizeGeoText(value.provincia);
    prov = dept.p.find((p) => normalizeGeoText(p.n) === targetProv);
  }

  let dist: UbigeoDistrito | undefined;
  if (prov && value.distritoId) {
    dist = prov.d.find((d) => d.id === value.distritoId);
  }
  if (prov && !dist && value.distrito) {
    const targetDist = normalizeGeoText(value.distrito);
    dist = prov.d.find((d) => normalizeGeoText(d.n) === targetDist);
  }

  return {
    deptId: dept?.id ?? "",
    provId: prov?.id ?? "",
    distId: dist?.id ?? "",
  };
}

function dedupeAndSort(items: string[]): string[] {
  const seen = new Map<string, string>();
  for (const raw of items) {
    const trimmed = raw.trim();
    if (!trimmed) continue;
    const key = normalizeGeoText(trimmed);
    if (!seen.has(key)) {
      seen.set(key, trimmed);
    }
  }
  return Array.from(seen.values()).sort((a, b) => a.localeCompare(b, "es"));
}

export default function TerritorialSelector({
  label,
  subtitle,
  value,
  onChange,
}: Props) {
  const initialIds = useMemo(() => resolveInitialIds(value), []); // eslint-disable-line react-hooks/exhaustive-deps

  const [deptId, setDeptId] = useState(initialIds.deptId);
  const [provId, setProvId] = useState(initialIds.provId);
  const [distId, setDistId] = useState(initialIds.distId);
  const [centroPoblado, setCentroPoblado] = useState(value?.centroPoblado ?? "");
  const [centroPobladoModo, setCentroPobladoModo] = useState<CentroPobladoModo>(
    value?.centroPobladoModo ?? "",
  );
  const [regionEclesiastica, setRegionEclesiastica] = useState(
    value?.regionEclesiastica ?? "",
  );
  const [centrosPoblados, setCentrosPoblados] = useState<string[]>([]);
  const [loadedDistId, setLoadedDistId] = useState<string>("");

  const onChangeRef = useRef(onChange);
  const centroPobladoRef = useRef(centroPoblado);
  const centroPobladoModoRef = useRef(centroPobladoModo);
  const regionRef = useRef(regionEclesiastica);

  useEffect(() => {
    onChangeRef.current = onChange;
    centroPobladoRef.current = centroPoblado;
    centroPobladoModoRef.current = centroPobladoModo;
    regionRef.current = regionEclesiastica;
  });

  const loadingCentros = Boolean(distId) && loadedDistId !== distId;

  const selectedDept = useMemo(
    () => departamentos.find((d) => d.id === deptId),
    [deptId],
  );

  const provincias = useMemo(
    () => (selectedDept ? selectedDept.p : []),
    [selectedDept],
  );

  const selectedProv = useMemo(
    () => provincias.find((p) => p.id === provId),
    [provincias, provId],
  );

  const distritos = useMemo(
    () => (selectedProv ? selectedProv.d : []),
    [selectedProv],
  );

  const selectedDist = useMemo(
    () => distritos.find((d) => d.id === distId),
    [distritos, distId],
  );

  const regionesDepto = useMemo(
    () =>
      selectedDept
        ? getRegionesPorUbicacion(selectedDept.n, selectedProv?.n)
        : [],
    [selectedDept, selectedProv],
  );

  const otrasRegiones = useMemo(
    () => TODAS_LAS_REGIONES.filter((r) => !regionesDepto.includes(r)),
    [regionesDepto],
  );

  const departamentoCanonico = useMemo(
    () =>
      selectedDept
        ? normalizeDepartamentoCanonico(selectedDept.n, selectedProv?.n)
        : "",
    [selectedDept, selectedProv],
  );

  const emitSelection = useCallback(
    (next: {
      deptId: string;
      provId: string;
      distId: string;
      centroPoblado: string;
      centroPobladoModo: CentroPobladoModo;
      regionEclesiastica: string;
    }) => {
      const dept = departamentos.find((d) => d.id === next.deptId);
      const prov = dept?.p.find((p) => p.id === next.provId);
      const dist = prov?.d.find((d) => d.id === next.distId);

      onChangeRef.current({
        departamento: dept?.n || "",
        departamentoId: next.deptId,
        provincia: prov?.n || "",
        provinciaId: next.provId,
        distrito: dist?.n || "",
        distritoId: next.distId,
        centroPoblado: next.centroPoblado,
        centroPobladoModo: next.centroPobladoModo,
        regionEclesiastica: next.regionEclesiastica,
      });
    },
    [],
  );

  // Cargar centros poblados desde Supabase + catálogo local al seleccionar distrito
  useEffect(() => {
    if (!distId || !selectedDist) {
      return;
    }

    let cancelled = false;
    const targetDistId = distId;
    const targetDistName = selectedDist.n;
    const targetDeptNorm = selectedDept ? normalizeGeoText(selectedDept.n) : "";

    async function fetchCentrosPoblados() {
      const localItems = getLocalCentrosPoblados(targetDistId);
      const remoteNames: string[] = [];

      try {
        const supabase = createClient();
        const [byUbigeo, byDistrito] = await Promise.all([
          supabase
            .from("centros_poblados")
            .select("nombre, departamento")
            .eq("activo", true)
            .eq("ubigeo_distrito", targetDistId),
          supabase
            .from("centros_poblados")
            .select("nombre, departamento")
            .eq("activo", true)
            .ilike("distrito", targetDistName),
        ]);

        if (!byUbigeo.error && Array.isArray(byUbigeo.data)) {
          for (const row of byUbigeo.data) {
            if (typeof row.nombre === "string" && row.nombre.trim()) {
              remoteNames.push(row.nombre);
            }
          }
        }

        if (!byDistrito.error && Array.isArray(byDistrito.data)) {
          for (const row of byDistrito.data) {
            if (typeof row.nombre !== "string" || !row.nombre.trim()) continue;
            if (
              typeof row.departamento === "string" &&
              row.departamento.trim() &&
              targetDeptNorm &&
              normalizeGeoText(row.departamento) !== targetDeptNorm
            ) {
              continue;
            }
            remoteNames.push(row.nombre);
          }
        }
      } catch {
        // Degradación controlada si la tabla o columnas aún no están disponibles
      }

      if (cancelled) return;

      const merged = dedupeAndSort([...remoteNames, ...localItems]);
      setCentrosPoblados(merged);
      setLoadedDistId(targetDistId);

      const currentModo = centroPobladoModoRef.current;
      const currentCp = centroPobladoRef.current;

      if (merged.length === 0) {
        const preservedText = currentModo === "sin_datos" ? currentCp : "";
        setCentroPobladoModo("sin_datos");
        setCentroPoblado(preservedText);
        emitSelection({
          deptId,
          provId,
          distId: targetDistId,
          centroPoblado: preservedText,
          centroPobladoModo: "sin_datos",
          regionEclesiastica: regionRef.current,
        });
      } else if (currentModo === "catalogo" && merged.includes(currentCp)) {
        emitSelection({
          deptId,
          provId,
          distId: targetDistId,
          centroPoblado: currentCp,
          centroPobladoModo: "catalogo",
          regionEclesiastica: regionRef.current,
        });
      } else if (currentModo === "otro") {
        emitSelection({
          deptId,
          provId,
          distId: targetDistId,
          centroPoblado: currentCp,
          centroPobladoModo: "otro",
          regionEclesiastica: regionRef.current,
        });
      } else {
        setCentroPobladoModo("");
        setCentroPoblado("");
        emitSelection({
          deptId,
          provId,
          distId: targetDistId,
          centroPoblado: "",
          centroPobladoModo: "",
          regionEclesiastica: regionRef.current,
        });
      }
    }

    fetchCentrosPoblados();

    return () => {
      cancelled = true;
    };
  }, [distId, deptId, provId, selectedDept, selectedDist, emitSelection]);

  const handleDepartamentoChange = (newDeptId: string) => {
    const nextDept = departamentos.find((d) => d.id === newDeptId);
    const nextRegiones = nextDept ? getRegionesPorUbicacion(nextDept.n) : [];
    const nextRegion = nextRegiones.length === 1 ? nextRegiones[0] : "";

    setDeptId(newDeptId);
    setProvId("");
    setDistId("");
    setLoadedDistId("");
    setCentroPoblado("");
    setCentroPobladoModo("");
    setCentrosPoblados([]);
    setRegionEclesiastica(nextRegion);

    emitSelection({
      deptId: newDeptId,
      provId: "",
      distId: "",
      centroPoblado: "",
      centroPobladoModo: "",
      regionEclesiastica: nextRegion,
    });
  };

  const handleProvinciaChange = (newProvId: string) => {
    const prevProv = selectedProv;
    const nextProv = selectedDept?.p.find((p) => p.id === newProvId);
    const nextRegiones = selectedDept
      ? getRegionesPorUbicacion(selectedDept.n, nextProv?.n)
      : [];
    const wasCallao =
      Boolean(prevProv && normalizeGeoText(prevProv.n) === "callao") ||
      regionEclesiastica === "Callao";

    let nextRegion: string;
    if (nextRegiones.length === 1) {
      nextRegion = nextRegiones[0];
    } else if (wasCallao) {
      nextRegion = "";
    } else {
      nextRegion = regionEclesiastica;
    }

    setProvId(newProvId);
    setDistId("");
    setLoadedDistId("");
    setCentroPoblado("");
    setCentroPobladoModo("");
    setCentrosPoblados([]);
    setRegionEclesiastica(nextRegion);

    emitSelection({
      deptId,
      provId: newProvId,
      distId: "",
      centroPoblado: "",
      centroPobladoModo: "",
      regionEclesiastica: nextRegion,
    });
  };

  const handleDistritoChange = (newDistId: string) => {
    setDistId(newDistId);
    setLoadedDistId("");
    setCentroPoblado("");
    setCentroPobladoModo("");
    if (!newDistId) {
      setCentrosPoblados([]);
    }

    emitSelection({
      deptId,
      provId,
      distId: newDistId,
      centroPoblado: "",
      centroPobladoModo: "",
      regionEclesiastica,
    });
  };

  const handleCentroPobladoSelect = (selectedVal: string) => {
    if (selectedVal === "__OTRO__") {
      setCentroPobladoModo("otro");
      setCentroPoblado("");
      emitSelection({
        deptId,
        provId,
        distId,
        centroPoblado: "",
        centroPobladoModo: "otro",
        regionEclesiastica,
      });
      return;
    }

    if (!selectedVal) {
      setCentroPobladoModo("");
      setCentroPoblado("");
      emitSelection({
        deptId,
        provId,
        distId,
        centroPoblado: "",
        centroPobladoModo: "",
        regionEclesiastica,
      });
      return;
    }

    setCentroPobladoModo("catalogo");
    setCentroPoblado(selectedVal);
    emitSelection({
      deptId,
      provId,
      distId,
      centroPoblado: selectedVal,
      centroPobladoModo: "catalogo",
      regionEclesiastica,
    });
  };

  const handleCentroPobladoCustomInput = (text: string) => {
    setCentroPoblado(text);
    emitSelection({
      deptId,
      provId,
      distId,
      centroPoblado: text,
      centroPobladoModo,
      regionEclesiastica,
    });
  };

  const handleRegionChange = (nextRegion: string) => {
    setRegionEclesiastica(nextRegion);
    emitSelection({
      deptId,
      provId,
      distId,
      centroPoblado,
      centroPobladoModo,
      regionEclesiastica: nextRegion,
    });
  };

  const selectCentroValue =
    centroPobladoModo === "otro"
      ? "__OTRO__"
      : centroPobladoModo === "catalogo"
        ? centroPoblado
        : "";

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h3 className="text-lg font-bold text-fg">{label}</h3>
        {subtitle && <p className="text-sm text-dim mt-0.5">{subtitle}</p>}
      </div>

      {/* Departamento */}
      <div className="flex flex-col gap-1">
        <label className="text-sm font-medium text-fg">Departamento</label>
        <select
          value={deptId}
          onChange={(e) => handleDepartamentoChange(e.target.value)}
          className="bg-base border border-edge rounded-lg px-3 py-2 text-sm text-fg focus:outline-none focus:ring-2 focus:ring-accent"
        >
          <option value="">Selecciona…</option>
          {departamentos.map((d) => (
            <option key={d.id} value={d.id}>
              {d.n}
            </option>
          ))}
        </select>
      </div>

      {/* Provincia */}
      <div className="flex flex-col gap-1">
        <label className="text-sm font-medium text-fg">Provincia</label>
        <select
          value={provId}
          disabled={!deptId}
          onChange={(e) => handleProvinciaChange(e.target.value)}
          className="bg-base border border-edge rounded-lg px-3 py-2 text-sm text-fg focus:outline-none focus:ring-2 focus:ring-accent disabled:opacity-40"
        >
          <option value="">Selecciona…</option>
          {provincias.map((p) => (
            <option key={p.id} value={p.id}>
              {p.n}
            </option>
          ))}
        </select>
      </div>

      {/* Distrito */}
      <div className="flex flex-col gap-1">
        <label className="text-sm font-medium text-fg">Distrito</label>
        <select
          value={distId}
          disabled={!provId}
          onChange={(e) => handleDistritoChange(e.target.value)}
          className="bg-base border border-edge rounded-lg px-3 py-2 text-sm text-fg focus:outline-none focus:ring-2 focus:ring-accent disabled:opacity-40"
        >
          <option value="">Selecciona…</option>
          {distritos.map((d) => (
            <option key={d.id} value={d.id}>
              {d.n}
            </option>
          ))}
        </select>
      </div>

      {/* Centro Poblado / Zona */}
      {distId && (
        <div className="flex flex-col gap-2">
          <label className="text-sm font-medium text-fg">
            Centro poblado / Zona
          </label>

          {loadingCentros ? (
            <p className="text-xs text-fg/60 py-2">
              Cargando centros poblados…
            </p>
          ) : centrosPoblados.length > 0 ? (
            <>
              <select
                value={selectCentroValue}
                onChange={(e) => handleCentroPobladoSelect(e.target.value)}
                className="bg-base border border-edge rounded-lg px-3 py-2 text-sm text-fg focus:outline-none focus:ring-2 focus:ring-accent"
              >
                <option value="">Selecciona un centro poblado…</option>
                {centrosPoblados.map((cp) => (
                  <option key={cp} value={cp}>
                    {cp}
                  </option>
                ))}
                <option value="__OTRO__">
                  Otro / No figura en la lista (detallar en Detalle del suceso)
                </option>
              </select>

              {centroPobladoModo === "otro" && (
                <div className="flex flex-col gap-1.5 mt-1">
                  <label className="text-xs font-medium text-fg/80">
                    Especifica el centro poblado o zona (referencia en ubicación)
                  </label>
                  <input
                    type="text"
                    value={centroPoblado}
                    onChange={(e) =>
                      handleCentroPobladoCustomInput(e.target.value)
                    }
                    placeholder="Ej. Anexo San José, caserío o sector…"
                    className="bg-base border border-edge rounded-lg px-3 py-2 text-sm text-fg focus:outline-none focus:ring-2 focus:ring-accent"
                  />
                  <p className="text-xs text-fg/60">
                    También puedes detallar la ubicación exacta en el Paso 4
                    (Detalle del suceso).
                  </p>
                </div>
              )}
            </>
          ) : (
            <>
              <select
                value="__SIN_DATOS__"
                disabled
                aria-label="Centro poblado sin catálogo"
                className="bg-base border border-edge rounded-lg px-3 py-2 text-sm text-fg/70 disabled:opacity-75"
              >
                <option value="__SIN_DATOS__">
                  Sin centros poblados registrados — detallar en Detalle del
                  suceso
                </option>
              </select>

              <div className="flex flex-col gap-1.5 mt-1">
                <label className="text-xs font-medium text-fg/80">
                  Centro poblado o zona (referencia en ubicación)
                </label>
                <input
                  type="text"
                  value={centroPoblado}
                  onChange={(e) =>
                    handleCentroPobladoCustomInput(e.target.value)
                  }
                  placeholder="Ej. Caserío, anexo o referencia…"
                  className="bg-base border border-edge rounded-lg px-3 py-2 text-sm text-fg focus:outline-none focus:ring-2 focus:ring-accent"
                />
                <p className="text-xs text-fg/60">
                  No hay centros poblados cargados para este distrito. Puedes
                  escribir la zona aquí o detallarla en el Paso 4 (Detalle del
                  suceso).
                </p>
              </div>
            </>
          )}
        </div>
      )}

      {/* Región Eclesiástica */}
      <div className="flex flex-col gap-1">
        <label className="text-sm font-medium text-fg">Región Eclesiástica</label>
        <select
          value={regionEclesiastica}
          onChange={(e) => handleRegionChange(e.target.value)}
          className="bg-base border border-edge rounded-lg px-3 py-2 text-sm text-fg focus:outline-none focus:ring-2 focus:ring-accent"
        >
          <option value="">Selecciona una región eclesiástica…</option>
          {regionesDepto.length > 0 && (
            <optgroup label={`Regiones eclesiásticas de ${departamentoCanonico}`}>
              {regionesDepto.map((reg) => (
                <option key={reg} value={reg}>
                  {reg}
                </option>
              ))}
            </optgroup>
          )}
          {otrasRegiones.length > 0 && (
            <optgroup
              label={
                regionesDepto.length > 0
                  ? "Otras regiones eclesiásticas"
                  : "Todas las regiones eclesiásticas"
              }
            >
              {otrasRegiones.map((reg) => (
                <option key={reg} value={reg}>
                  {reg}
                </option>
              ))}
            </optgroup>
          )}
        </select>
      </div>
    </div>
  );
}
