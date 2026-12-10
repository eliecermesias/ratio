"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

export function SecurityUserSearch({
  initialValue,
  pageSize,
}: {
  initialValue: string;
  pageSize: number;
}) {
  const router = useRouter();
  const [value, setValue] = useState(initialValue);
  const firstRender = useRef(true);
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    const timer = window.setTimeout(() => {
      const params = new URLSearchParams();
      if (value.trim()) params.set("q", value.trim());
      if (pageSize !== 10) params.set("pageSize", String(pageSize));
      router.replace(`/seguridad/usuarios${params.size ? `?${params}` : ""}`, {
        scroll: false,
      });
    }, 140);
    return () => window.clearTimeout(timer);
  }, [pageSize, router, value]);
  return (
    <div className="security-user-search" role="search">
      <label htmlFor="security-user-query">Buscar usuario</label>
      <input
        id="security-user-query"
        type="search"
        value={value}
        onChange={(event) => setValue(event.target.value)}
        placeholder="Nombre o correo electrónico"
        autoComplete="off"
      />
      <span className="security-search-status" aria-live="polite">
        {value.trim() ? "Filtrando…" : "Todos los usuarios"}
      </span>
    </div>
  );
}

export function SecurityUserPagination({
  query,
  pageSize,
  page,
  total,
  totalPages,
}: {
  query: string;
  pageSize: number;
  page: number;
  total: number;
  totalPages: number;
}) {
  const router = useRouter();
  const [size, setSize] = useState(pageSize);
  const navigate = (nextPage: number, nextSize: number) => {
    const params = new URLSearchParams();
    if (query.trim()) params.set("q", query.trim());
    if (nextPage > 1) params.set("page", String(nextPage));
    if (nextSize !== 10) params.set("pageSize", String(nextSize));
    router.replace(`/seguridad/usuarios${params.size ? `?${params}` : ""}`, {
      scroll: false,
    });
  };
  return (
    <div className="security-user-controls security-user-controls-bottom">
      <span className="security-result-count">{total} usuarios</span>
      <label className="security-page-size">
        Mostrar
        <select
          value={size}
          onChange={(event) => {
            const nextSize = Number(event.target.value);
            setSize(nextSize);
            navigate(1, nextSize);
          }}
        >
          <option value={10}>10</option>
          <option value={15}>15</option>
          <option value={20}>20</option>
          <option value={0}>Todos</option>
        </select>
      </label>
      {pageSize > 0 && totalPages > 1 && (
        <nav
          className="security-pagination"
          aria-label="Paginación de usuarios"
        >
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => navigate(page - 1, size)}
          >
            Anterior
          </button>
          <span>
            Página {page} de {totalPages}
          </span>
          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => navigate(page + 1, size)}
          >
            Siguiente
          </button>
        </nav>
      )}
    </div>
  );
}
