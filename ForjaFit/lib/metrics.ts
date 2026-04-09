/** Fórmula de Epley: estima el 1RM a partir de peso y repeticiones */
export function calcular1RM(peso: number, reps: number): number {
  if (reps === 1) return peso;
  return Math.round(peso * (1 + reps / 30));
}

/** Volumen total = suma de (reps × peso) para cada serie */
export function calcularVolumen(
  sets: { repeticiones: number | null; peso_kg: number | null }[]
): number {
  return sets.reduce((acc, s) => {
    if (s.repeticiones && s.peso_kg) {
      return acc + s.repeticiones * s.peso_kg;
    }
    return acc;
  }, 0);
}

/** Devuelve la fecha de hoy en formato YYYY-MM-DD */
export function fechaHoy(): string {
  return new Date().toISOString().split('T')[0];
}

/** Devuelve la fecha de hace N días en formato YYYY-MM-DD */
export function fechaHaceNDias(n: number): string {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d.toISOString().split('T')[0];
}

/** Formatea una fecha YYYY-MM-DD a texto legible en español */
export function formatearFecha(fecha: string): string {
  const [year, month, day] = fecha.split('-').map(Number);
  const d = new Date(year, month - 1, day);
  return d.toLocaleDateString('es-ES', {
    weekday: 'long',
    day: 'numeric',
    month: 'short',
  });
}
