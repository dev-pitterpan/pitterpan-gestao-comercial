export async function register() {
  if (
    process.env.NEXT_RUNTIME === "edge" ||
    process.env.VERCEL ||
    process.env.WORKFLOW_TARGET_WORLD !== "@workflow/world-postgres"
  )
    return;

  const { getWorld } = await import("workflow/runtime");
  const world = await getWorld();
  await world.start?.();
}
