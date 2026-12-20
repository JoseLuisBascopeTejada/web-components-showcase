# Web Components Showcase

Galería interactiva de componentes y animaciones web listos para usar: botones, cards, formularios, fondos animados, efectos de mouse y transiciones. Cada demo es copiable, incluye su prompt y una nota de costo de rendimiento.

## Principios
- 100% gratuito (desarrollo y hosting).
- Rendimiento estable: CSS primero, carga diferida, un solo canvas activo, degradación en gama baja y `prefers-reduced-motion`.
- Desarrollo con Spec-Driven Development: ver `specs/`.

## Desarrollo

Requiere Docker Desktop. No hace falta instalar Node.

```bash
docker compose up dev                  # http://localhost:4321
docker compose run --rm build          # genera dist/
docker compose --profile lighthouse run --rm lighthouse  # auditoría local
```

(Los servicios se crean en la Fase 1; ver `specs/01-foundation/spec.md`.)

## Documentación
- `AGENTS.md`: reglas para los agentes de OpenCode.
- `specs/00-constitution.md`: principios y presupuesto de rendimiento.
- `specs/01-foundation/`: fase actual.

## Licencia
MIT