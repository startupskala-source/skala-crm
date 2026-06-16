export { default } from "next-auth/middleware";

export const config = {
  matcher: [
    /*
     * Protege todas as rotas exceto:
     * - /login (página de login)
     * - /api/auth (rotas de autenticação do NextAuth)
     * - /_next (arquivos estáticos do Next.js)
     * - /favicon.ico, /images (arquivos públicos)
     */
    "/((?!login|api/auth|_next/static|_next/image|favicon.ico|images).*)",
  ],
};
