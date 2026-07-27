/**
 * Exposes the canonical checkout endpoint by reusing the transactional order
 * creation handler. POST /api/orders remains available for older clients.
 */
export { POST } from "../orders/route";
