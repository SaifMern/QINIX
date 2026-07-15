// End-to-end tests for the super-admin "create_user" / "reset_user_password"
// flow. Each test creates a user via the edge function, then attempts to
// sign in with the supplied password using the anon client to verify the
// credentials actually work (or fail with the expected message).
//
// Requirements (set in .env at project root):
//   VITE_SUPABASE_URL
//   VITE_SUPABASE_PUBLISHABLE_KEY
//   SUPER_ADMIN_EMAIL       — email of an existing super admin account
//   SUPER_ADMIN_PASSWORD    — password for that account
//
// Cleanup: any user created with prefix `e2e-superadmin-` is deleted at the
// end of each test, using the same super-admin session.

import "https://deno.land/std@0.224.0/dotenv/load.ts";
import {
  assert,
  assertEquals,
  assertStringIncludes,
} from "https://deno.land/std@0.224.0/assert/mod.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.57.2";

const SUPABASE_URL = Deno.env.get("VITE_SUPABASE_URL")!;
const ANON_KEY = Deno.env.get("VITE_SUPABASE_PUBLISHABLE_KEY")!;
const SUPER_ADMIN_EMAIL = Deno.env.get("SUPER_ADMIN_EMAIL") ?? "";
const SUPER_ADMIN_PASSWORD = Deno.env.get("SUPER_ADMIN_PASSWORD") ?? "";

const haveCreds = Boolean(SUPER_ADMIN_EMAIL && SUPER_ADMIN_PASSWORD);
const skip = !haveCreds;
if (skip) {
  console.warn(
    "[super-admin.test] SUPER_ADMIN_EMAIL / SUPER_ADMIN_PASSWORD not set — " +
      "tests will be skipped. Add them to .env to enable e2e auth checks.",
  );
}

// ---------- helpers ---------------------------------------------------------

function uniqEmail(tag: string) {
  return `e2e-superadmin-${tag}-${Date.now()}-${Math.random()
    .toString(36)
    .slice(2, 8)}@example.com`;
}

async function getSuperAdminToken(): Promise<string> {
  const client = createClient(SUPABASE_URL, ANON_KEY, {
    auth: { persistSession: false },
  });
  const { data, error } = await client.auth.signInWithPassword({
    email: SUPER_ADMIN_EMAIL,
    password: SUPER_ADMIN_PASSWORD,
  });
  if (error || !data.session) {
    throw new Error(
      `Failed to sign in as super admin (${SUPER_ADMIN_EMAIL}): ${
        error?.message ?? "no session"
      }`,
    );
  }
  return data.session.access_token;
}

interface SuperAdminResponse<T = unknown> {
  status: number;
  body: T & { error?: string };
}

async function callSuperAdmin<T = Record<string, unknown>>(
  token: string,
  action: string,
  payload: Record<string, unknown>,
): Promise<SuperAdminResponse<T>> {
  const res = await fetch(`${SUPABASE_URL}/functions/v1/super-admin`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
      apikey: ANON_KEY,
    },
    body: JSON.stringify({ action, payload }),
  });
  const body = await res.json().catch(() => ({}));
  return { status: res.status, body };
}

async function tryLogin(email: string, password: string) {
  const client = createClient(SUPABASE_URL, ANON_KEY, {
    auth: { persistSession: false },
  });
  const { data, error } = await client.auth.signInWithPassword({
    email,
    password,
  });
  return { ok: !!data.session, error: error?.message ?? null };
}

async function deleteUser(token: string, userId: string) {
  try {
    await callSuperAdmin(token, "delete_user", { user_id: userId });
  } catch (_e) {
    // best effort
  }
}

// ---------- tests -----------------------------------------------------------

Deno.test({
  name: "create_user with strong password → login succeeds",
  ignore: skip,
  async fn() {
    const token = await getSuperAdminToken();
    const email = uniqEmail("happy");
    const password = `Zx9!q${crypto.randomUUID().slice(0, 18)}A`;

    const created = await callSuperAdmin<{
      user: { id: string };
      existed: boolean;
    }>(token, "create_user", {
      email,
      password,
      full_name: "E2E Happy Path",
      organization_id: null,
      role: null,
    });

    try {
      assertEquals(created.status, 200, JSON.stringify(created.body));
      assert(!created.body.error, `unexpected error: ${created.body.error}`);
      assert(created.body.user?.id, "expected user id");
      assertEquals(created.body.existed, false);

      const login = await tryLogin(email, password);
      assert(login.ok, `expected login to succeed, got: ${login.error}`);
    } finally {
      if (created.body.user?.id) await deleteUser(token, created.body.user.id);
    }
  },
});

Deno.test({
  name: "create_user with weak/breached password → returns HIBP error, no login",
  ignore: skip,
  async fn() {
    const token = await getSuperAdminToken();
    const email = uniqEmail("weak");
    // Well-known breached password
    const password = "password123";

    const res = await callSuperAdmin(token, "create_user", {
      email,
      password,
      full_name: "E2E Weak",
      organization_id: null,
      role: null,
    });

    assertEquals(res.status, 200, "edge function returns 200 with error body");
    assert(res.body.error, "expected error message in body");
    const low = res.body.error!.toLowerCase();
    assert(
      low.includes("weak") || low.includes("pwned") || low.includes("breach") ||
        low.includes("password"),
      `expected HIBP/password message, got: ${res.body.error}`,
    );

    const login = await tryLogin(email, password);
    assertEquals(login.ok, false, "user should not exist / login should fail");
  },
});

Deno.test({
  name: "create_user with short password (<8) → returns validation error",
  ignore: skip,
  async fn() {
    const token = await getSuperAdminToken();
    const email = uniqEmail("short");
    const password = "abc12";

    const res = await callSuperAdmin(token, "create_user", {
      email,
      password,
      full_name: "E2E Short",
      organization_id: null,
      role: null,
    });

    assertEquals(res.status, 200);
    assert(res.body.error, "expected error in body");
    assertStringIncludes(res.body.error!.toLowerCase(), "password");

    const login = await tryLogin(email, password);
    assertEquals(login.ok, false);
  },
});

Deno.test({
  name:
    "create_user for existing email → password is reset, returns existed:true, login works with NEW password",
  ignore: skip,
  async fn() {
    const token = await getSuperAdminToken();
    const email = uniqEmail("dup");
    const firstPassword = `First!${crypto.randomUUID().slice(0, 18)}A`;
    const secondPassword = `Second!${crypto.randomUUID().slice(0, 18)}B`;

    const first = await callSuperAdmin<{
      user: { id: string };
      existed: boolean;
    }>(token, "create_user", {
      email,
      password: firstPassword,
      full_name: "E2E Dup",
      organization_id: null,
      role: null,
    });

    try {
      assertEquals(first.status, 200, JSON.stringify(first.body));
      assert(first.body.user?.id);
      assertEquals(first.body.existed, false);

      // Recreate the same email with a different password
      const second = await callSuperAdmin<{
        user: { id: string };
        existed: boolean;
      }>(token, "create_user", {
        email,
        password: secondPassword,
        full_name: "E2E Dup Reset",
        organization_id: null,
        role: null,
      });
      assertEquals(second.status, 200, JSON.stringify(second.body));
      assertEquals(second.body.existed, true, "should report existed:true");
      assertEquals(
        second.body.user?.id,
        first.body.user?.id,
        "should reuse the existing user id",
      );

      // Old password must no longer work
      const oldLogin = await tryLogin(email, firstPassword);
      assertEquals(oldLogin.ok, false, "old password should be invalid");

      // New password must work
      const newLogin = await tryLogin(email, secondPassword);
      assert(
        newLogin.ok,
        `expected login with new password to succeed, got: ${newLogin.error}`,
      );
    } finally {
      if (first.body.user?.id) await deleteUser(token, first.body.user.id);
    }
  },
});

Deno.test({
  name:
    "reset_user_password → user can log in with the new password (and not the old one)",
  ignore: skip,
  async fn() {
    const token = await getSuperAdminToken();
    const email = uniqEmail("reset");
    const initialPassword = `Init!${crypto.randomUUID().slice(0, 18)}A`;
    const resetPassword = `Reset!${crypto.randomUUID().slice(0, 18)}B`;

    const created = await callSuperAdmin<{ user: { id: string } }>(
      token,
      "create_user",
      {
        email,
        password: initialPassword,
        full_name: "E2E Reset",
        organization_id: null,
        role: null,
      },
    );

    try {
      assert(created.body.user?.id, JSON.stringify(created.body));
      const userId = created.body.user.id;

      // Verify initial login works
      const before = await tryLogin(email, initialPassword);
      assert(before.ok, `initial login failed: ${before.error}`);

      // Reset the password as super admin
      const reset = await callSuperAdmin(token, "reset_user_password", {
        user_id: userId,
        new_password: resetPassword,
      });
      assertEquals(reset.status, 200, JSON.stringify(reset.body));
      assert(!reset.body.error, `unexpected error: ${reset.body.error}`);

      // Old password must fail
      const oldLogin = await tryLogin(email, initialPassword);
      assertEquals(oldLogin.ok, false, "old password should no longer work");

      // New password must succeed
      const newLogin = await tryLogin(email, resetPassword);
      assert(newLogin.ok, `reset login failed: ${newLogin.error}`);
    } finally {
      if (created.body.user?.id) await deleteUser(token, created.body.user.id);
    }
  },
});

Deno.test({
  name: "reset_user_password with short password → returns validation error",
  ignore: skip,
  async fn() {
    const token = await getSuperAdminToken();
    const email = uniqEmail("resetshort");
    const initialPassword = `Init!${crypto.randomUUID().slice(0, 18)}A`;

    const created = await callSuperAdmin<{ user: { id: string } }>(
      token,
      "create_user",
      {
        email,
        password: initialPassword,
        full_name: "E2E Reset Short",
        organization_id: null,
        role: null,
      },
    );

    try {
      const userId = created.body.user!.id;
      const res = await callSuperAdmin(token, "reset_user_password", {
        user_id: userId,
        new_password: "abc12",
      });
      assertEquals(res.status, 200);
      assert(res.body.error);
      assertStringIncludes(res.body.error!.toLowerCase(), "password");

      // Original password still works
      const login = await tryLogin(email, initialPassword);
      assert(login.ok, "original password should still work after failed reset");
    } finally {
      if (created.body.user?.id) await deleteUser(token, created.body.user.id);
    }
  },
});

Deno.test({
  name: "super-admin endpoint rejects calls without a super-admin JWT",
  ignore: skip,
  async fn() {
    // No Authorization header at all
    const res = await fetch(`${SUPABASE_URL}/functions/v1/super-admin`, {
      method: "POST",
      headers: { "Content-Type": "application/json", apikey: ANON_KEY },
      body: JSON.stringify({
        action: "create_user",
        payload: {
          email: uniqEmail("unauth"),
          password: "Whatever!12345",
        },
      }),
    });
    const body = await res.json().catch(() => ({}));
    assert(
      res.status === 401 || body?.error,
      `expected auth rejection, got ${res.status}: ${JSON.stringify(body)}`,
    );
  },
});
