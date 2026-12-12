# VivoRank Training — Handoff V1 para Codex

Paquete funcional, visual y técnico · 11 de diciembre de 2026

## Objetivo

Construir una PWA independiente, gratuita, bilingüe y offline-first para crear y ejecutar rutinas temporizadas. El producto pertenece a la marca VivoRank, pero no depende técnicamente de la aplicación VivoRank existente. Esta implementación también sirve como prueba de aceptación del orquestador global de Playbooks.

## Contenido y orden de lectura

1. [FUNCTIONAL-V1.1.md](FUNCTIONAL-V1.1.md): fuente de verdad funcional; define el alcance y los criterios de aceptación.
2. [DESIGN.md](DESIGN.md): guía UX/UI y adaptación de la marca.
3. [TECHNICAL-DESIGN.md](TECHNICAL-DESIGN.md): decisiones de implementación para arquitectura, persistencia, temporización, offline y validación de V1.
4. [PLAYBOOK-V1.md](PLAYBOOK-V1.md): etapas y prompts compatibles con el orquestador, preparado para ejecución con el runner real.
5. [Pantallas Stitch](stitch_premium_workout_timer_pwa/image.png), [sistema de diseño original](stitch_premium_workout_timer_pwa/trainflow_design_system.md) y prototipos HTML dentro de `stitch_premium_workout_timer_pwa/`.
6. [README del catálogo](README.md) y [manifiesto de ejercicios](exercises-v1.json).

## Decisiones V1 y límites operativos

- Alcance acordado: timer, biblioteca básica editable, rutinas manuales, offline, gratuito, sin backend ni cuenta, PWA independiente; marca VivoRank Training.
- Se adopta el baseline complementario de `FUNCTIONAL-V1.1.md` §12.2 para implementar el MVP, sin ampliar el alcance comercial.
- Decisiones de implementación V1: React + TypeScript + Vite, React Router, Dexie, `vite-plugin-pwa`/Workbox y npm; repetir desde la instantánea original; JPEG/PNG/WebP, sin SVG, máximo 10 MiB por imagen; objetivo de transición del temporizador dentro de 500 ms del deadline en primer plano, sin deriva acumulada.
- La captura original no permite recuperar fuentes, tokens exactos ni artes originales; los recortes conservan la resolución disponible. Los diseños con TrainFlow son referencias que deben adaptarse a la nueva marca. Las exportaciones originales y el icono/logotipo final no están incluidos; el símbolo temporal descrito en `DESIGN.md` permite implementar V1.
- No se incluyen fotografías demostrativas de ejercicios, porque no se dispone de recursos autorizados. Las imágenes son opcionales y el manifiesto contiene `null` en todos esos campos. Se recomienda crear un placeholder neutro local; todavía no está incluido.
- `training.vivorank.com` es una propuesta de subdominio, no una configuración realizada ni una dependencia de ejecución.
- Fuera de alcance: IA, monetización (incluida afiliación), comunidad, marketplace, cuenta, backend, sincronización, importación/exportación, historial persistente, rutinas precargadas, planes deportivos y cualquier roadmap posterior.

## Ejecución del Playbook

Usá `FUNCTIONAL-V1.1.md` como fuente funcional, `DESIGN.md` y los prototipos Stitch como referencia visual, y `TECHNICAL-DESIGN.md` como decisiones de implementación para V1. Resuelve las decisiones técnicas y complementarias dentro del alcance documentado, adopta defaults razonados y registra las decisiones y su justificación. Consulta al usuario solo si aparece una decisión material que no pueda resolverse con el contexto disponible.

Desde la raíz del repositorio, ejecuta el Playbook con el runner real y una raíz de artefactos nueva:

```powershell
codex-orchestrator --plan .\docs\PLAYBOOK-V1.md --runner real --output-root .\.tmp\codex-plan-orchestrator\clean-run-2026-12-12
```

La raíz nueva produce artefactos bajo `.tmp/codex-plan-orchestrator/clean-run-2026-12-12/playbook-v1/`, sin reutilizar el estado anterior de `.tmp/codex-plan-orchestrator/playbook-v1/`.

Los artefactos de la ejecución anterior se conservan para auditoría. El runner registró las llamadas como `completed` aunque no se implementó la aplicación; distinguir éxito técnico de llamada y cumplimiento de objetivos queda anotado como oportunidad futura para el orquestador global, sin modificar ahora su código ni el contrato V1.
