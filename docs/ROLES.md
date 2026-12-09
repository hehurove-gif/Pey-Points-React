# Vistas Administrador y Cliente

- **Administrador**: cobrar, pagos en vivo, clientes y cupones, programa de lealtad, auditoría.
- **Cliente**: "Mi tarjeta" (consulta por celular; sellos, saldo y cupones). Enlace directo: `/#cliente`.

**Límite importante:** el backend no tiene usuarios ni sesiones, así que el selector "Vista" solo cambia lo que
se muestra. Quien conozca la URL del API puede llamar a todos los endpoints igual. La protección real requiere
login en el servidor (ver `docs/JWT.md` y `docs/PLAN-BACKEND.md`). Mientras tanto no publiques el enlace de
administrador a clientes: entrégales solo el `/#cliente`.
