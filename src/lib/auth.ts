import { NextAuthOptions } from "next-auth";
import GoogleProvider from "next-auth/providers/google";
import { supabaseAdmin } from "./supabase";
import { getUserAccess } from "./access";
import { normalizeEmail } from "@/helpers/access";

/**
 * How often a signed-in session re-reads its access from the database.
 * A level change or a removed access takes effect within this window, without a new login.
 */
const ACCESS_RECHECK_MS = 5 * 60 * 1000;

export const authOptions: NextAuthOptions = {
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID as string,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET as string,
      // Sempre mostra o seletor de contas do Google, mesmo com uma sessão Google ativa no navegador
      authorization: { params: { prompt: "select_account" } },
    }),
  ],
  session: {
    strategy: "jwt",
  },
  pages: {
    error: "/",
  },
  callbacks: {
    async signIn({ user }) {
      if (!user.email) return false;
      const ds_email = normalizeEmail(user.email);

      try {
        // 1. Só entra quem está na lista de acessos com status 'accepted'
        const { data: allowed, error: allowedError } = await supabaseAdmin
          .from("tbl_allowed_users")
          .select("ds_invite_status")
          .eq("ds_email", ds_email)
          .maybeSingle();

        if (allowedError || !allowed || allowed.ds_invite_status !== "accepted") {
          console.warn(
            `Acesso negado para: ${ds_email} (Status: ${allowed?.ds_invite_status || "Inexistente"})`,
          );
          return false;
        }

        // 2. Sincroniza com tbl_users. O nível (ds_role) não é tocado aqui:
        //    quem define é a área de administração (ou o banco, para o Proprietário).
        const { error } = await supabaseAdmin
          .from("tbl_users")
          .upsert(
            { ds_email, ...(user.name && { ds_name: user.name }) },
            { onConflict: "ds_email" },
          );

        if (error) {
          console.error("Error syncing user with Supabase:", error);
        }
      } catch (err) {
        console.error("Unexpected error during Supabase sync:", err);
        return false;
      }
      return true;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id_user = token.id_user;
        session.user.ds_role = token.ds_role;
      }
      return session;
    },
    async jwt({ token, user }) {
      const checkedAt = token.dt_access_checked ?? 0;
      const isDue = Boolean(user) || Date.now() - checkedAt > ACCESS_RECHECK_MS;
      if (!isDue) return token;

      // Acesso removido: a sessão fica sem id_user e as rotas privadas recusam
      const access = await getUserAccess(token.email);
      token.id_user = access?.id_user ?? "";
      token.ds_role = access?.ds_role ?? "";
      token.dt_access_checked = Date.now();
      return token;
    },
  },
  secret: process.env.NEXTAUTH_SECRET,
};
