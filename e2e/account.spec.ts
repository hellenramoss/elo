import { test, expect } from "@playwright/test";
test.skip(
  process.env.ELO_AUTH_E2E !== "1",
  "Requires isolated Neon development branch and local API",
);
test("real account lifecycle, private snapshots and revision conflicts", async ({
  page,
  browser,
}) => {
  test.setTimeout(90000);
  await page.goto("/");
  await page
    .getByRole("button", { name: "Entrar / Criar conta", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Quero criar uma conta", exact: true })
    .click();
  await page.getByLabel("Como podemos chamar você?").fill("Teste Elo");
  const email = `elo-e2e-${Date.now()}@example.test`;
  const password = `EloTest-${crypto.randomUUID()}`;
  await page.getByLabel("Email", { exact: true }).fill(email);
  await page.getByLabel("Senha", { exact: true }).fill(password);
  await page
    .getByRole("button", { name: "Criar minha conta", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Minha conta", exact: true }),
  ).toBeVisible();
  await expect(page.getByLabel("Registros na conta")).toContainText(
    "ainda não tem registros",
  );
  await page
    .getByRole("button", { name: "Novo registro", exact: true })
    .click();
  await page
    .getByRole("textbox", { name: "Detalhes", exact: true })
    .fill("Registro fictício de integração");
  await page
    .getByRole("combobox", { name: "Intensidade", exact: true })
    .selectOption("mild");
  await page.getByLabel("Valor gasto (R$)", { exact: true }).fill("25,50");
  await page
    .getByRole("button", { name: "Salvar registro", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Salvar na conta", exact: true })
    .click();
  await expect(page.getByLabel("Registros na conta")).toContainText(
    "Cópia salva na sua conta",
  );
  await page.reload();
  await expect(
    page.getByRole("button", { name: "Minha conta", exact: true }),
  ).toBeVisible();
  await expect(page.locator(".entry")).toContainText(
    "Registro fictício de integração",
  );
  const api = await page.evaluate(async () => {
    const { accountToken } = await import("/src/auth.ts");
    const token = await accountToken();
    const first = await fetch("/api/state", {
      headers: { Authorization: `Bearer ${token}` },
    });
    const data = await first.json();
    const headers = {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      "If-Match": String(data.revision),
    };
    const write = await fetch("/api/state", {
      method: "PUT",
      headers,
      body: JSON.stringify(data.store),
    });
    const stale = await fetch("/api/state", {
      method: "PUT",
      headers,
      body: JSON.stringify(data.store),
    });
    const unauthorized = await fetch("/api/state");
    const forged = await fetch("/api/state", {
      headers: { Authorization: "Bearer fake-token" },
    });
    return {
      write: write.status,
      stale: stale.status,
      unauthorized: unauthorized.status,
      forged: forged.status,
      symptomSeverity: data.store.entries[0]?.fertility?.severity,
      cost: data.store.entries[0]?.costCents,
      cycle: data.store.entries[0]?.cycleId === data.store.activeCycleId,
      version: data.store.version,
    };
  });
  expect(api).toEqual({
    write: 200,
    stale: 409,
    unauthorized: 401,
    forged: 401,
    symptomSeverity: "mild",
    cost: 2550,
    cycle: true,
    version: 3,
  });
  await page.getByRole("button", { name: "Consultar versão da conta" }).click();
  await expect(
    page.getByRole("button", { name: "Salvar na conta", exact: true }),
  ).toBeDisabled();
  await page
    .getByRole("button", { name: "Carregar da conta", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Confirmar carregamento", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Salvar na conta", exact: true }),
  ).toBeEnabled();
  await page.getByRole("button", { name: "Minha conta", exact: true }).click();
  await page
    .getByRole("button", { name: "Sair da conta", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Entrar / Criar conta", exact: true }),
  ).toBeVisible();
  await expect(page.locator(".entry")).toHaveCount(0);
  await page
    .getByRole("button", { name: "Entrar / Criar conta", exact: true })
    .click();
  await page.getByLabel("Email", { exact: true }).fill(email);
  await page.getByLabel("Senha", { exact: true }).fill("wrong-password");
  await page.getByRole("button", { name: "Entrar", exact: true }).click();
  await expect(page.getByRole("alert")).toContainText(/senha|entrar/);
  await page.getByLabel("Senha", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Entrar", exact: true }).click();
  await expect(page.locator(".entry")).toContainText(
    "Registro fictício de integração",
  );
  const other = await browser.newContext();
  const otherPage = await other.newPage();
  await otherPage.goto(process.env.ELO_TEST_URL!);
  await otherPage
    .getByRole("button", { name: "Entrar / Criar conta", exact: true })
    .click();
  await otherPage
    .getByRole("button", { name: "Quero criar uma conta", exact: true })
    .click();
  await otherPage
    .getByLabel("Como podemos chamar você?")
    .fill("Outra conta fictícia");
  await otherPage.getByLabel("Email", { exact: true }).fill(`other-${email}`);
  await otherPage.getByLabel("Senha", { exact: true }).fill(password);
  await otherPage
    .getByRole("button", { name: "Criar minha conta", exact: true })
    .click();
  await expect(otherPage.getByLabel("Registros na conta")).toContainText(
    "ainda não tem registros",
  );
  await expect(otherPage.locator(".entry")).toHaveCount(0);
  await other.close();
});
