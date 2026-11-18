import { createInstructorRouter } from "./router.js";

export async function mountInstructorApp(customRoot = null) {
  const root = customRoot || document.getElementById("instructor-root");
  if (!root) {
    return null;
  }
  const router = createInstructorRouter({ root });
  await router.start();
  return router;
}

if (typeof window !== "undefined" && typeof document !== "undefined") {
  mountInstructorApp();
}
