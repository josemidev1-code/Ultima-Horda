/** La esquina del plano cercano y el temblor permanecen dentro del radio de la cápsula
 * incluso con FOV ancho y ventanas panorámicas. No desplaza el punto de mira. */
export function eyeNear(aspect: number, fov: number, radius: number) {
  const corner = Math.tan(fov * Math.PI / 360) * Math.hypot(1, aspect);
  const clearance = Math.max(0.01, radius - 0.06); // shake máx. 0.042 + redondeo de la foto
  return Math.min(0.03, clearance / Math.hypot(1, corner));
}
