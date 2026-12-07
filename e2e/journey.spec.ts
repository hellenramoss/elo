import { test, expect } from "@playwright/test";
test("three phases, local persistence, diary, export and deletion", async ({
  page,
}) => {
  const failures: string[] = [];
  page.on("pageerror", (error) => failures.push(error.message));
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Um passo de cada vez." }),
  ).toBeVisible();
  await expect(page.locator("canvas")).toBeVisible();
  await page.getByRole("button", { name: "Endométrio", exact: true }).click();
  await expect(page.locator(".structure-description")).toContainText(
    "Revestimento interno",
  );
  await page
    .getByRole("button", { name: "Novo registro", exact: true })
    .click();
  await page
    .getByRole("textbox", { name: "Detalhes" })
    .fill("Cólica leve — dado fictício");
  await page
    .getByRole("combobox", { name: "Intensidade", exact: true })
    .selectOption("mild");
  await page.getByRole("button", { name: "Salvar registro" }).click();
  await expect(page.locator(".entry")).toContainText("Cólica leve");
  await page.reload();
  await expect(page.locator(".entry")).toContainText("Cólica leve");
  await page
    .getByRole("button", { name: "Minha gravidez Uma descoberta por dia" })
    .click();
  await expect(
    page.getByRole("heading", { name: "Crescendo, juntos." }),
  ).toBeVisible();
  await expect(page.locator(".entry")).toHaveCount(0);
  await page
    .getByRole("button", { name: "Meu bebê Os primeiros encontros" })
    .click();
  await page.getByRole("button", { name: "Mamada", exact: true }).click();
  await page.getByLabel("Duração em minutos").fill("15");
  await page.getByRole("button", { name: "Salvar registro" }).click();
  await expect(page.locator(".entry")).toContainText("Mama esquerda");
  await page
    .getByRole("button", { name: "Meus registros", exact: true })
    .click();
  const download = page.waitForEvent("download");
  await page
    .getByRole("button", { name: "Exportar todos", exact: true })
    .click();
  expect((await download).suggestedFilename()).toMatch(/^elo-registros-/);
  await page
    .getByRole("button", { name: "Apagar todos os dados", exact: true })
    .click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Apagar todos os dados", exact: true })
    .click();
  await expect(page.locator(".entry")).toHaveCount(0);
  await page.reload();
  await expect(page.locator(".entry")).toHaveCount(0);
  expect(failures).toEqual([]);
});
test("structured feeding, diaper and sleep records with persistent paused timer", async ({
  page,
}) => {
  await page.clock.install({ time: new Date("2026-12-07T12:00:00Z") });
  await page.goto("/");
  await page
    .getByRole("button", { name: "Meu bebê Os primeiros encontros" })
    .click();
  await page
    .getByRole("button", { name: "Iniciar mamada", exact: true })
    .click();
  await page.clock.fastForward(90000);
  await page.getByRole("button", { name: "Pausar", exact: true }).click();
  await expect(page.getByLabel("Tempo do cronômetro")).toHaveText("01:30");
  await page.reload();
  await expect(
    page.getByRole("button", { name: "Retomar", exact: true }),
  ).toBeVisible();
  await page.clock.fastForward(60000);
  await expect(page.getByLabel("Tempo do cronômetro")).toHaveText("01:30");
  await page.getByRole("button", { name: "Retomar", exact: true }).click();
  await page.clock.fastForward(30000);
  await page
    .getByRole("button", { name: "Encerrar e salvar", exact: true })
    .click();
  await expect(page.locator(".entry")).toContainText("02:00");
  await expect(page.getByLabel("Cronômetro em andamento")).toHaveCount(0);
  await page.getByRole("button", { name: "Mamada", exact: true }).click();
  await page.getByLabel("Tipo de alimentação").selectOption("formula");
  await page.getByLabel("Volume em ml").fill("60");
  await page.getByRole("button", { name: "Salvar registro" }).click();
  await expect(page.locator(".entries")).toContainText("Fórmula · 60 ml");
  await page.getByRole("button", { name: "Fralda", exact: true }).click();
  await page
    .getByRole("combobox", { name: "Conteúdo", exact: true })
    .selectOption("both");
  await page.getByRole("button", { name: "Salvar registro" }).click();
  await expect(page.locator(".entries")).toContainText("Xixi e cocô");
  await page.getByRole("button", { name: "Sono", exact: true }).click();
  await page.getByLabel("Duração em minutos").fill("90");
  await page.getByRole("button", { name: "Salvar registro" }).click();
  await expect(page.locator(".care-summary")).toContainText("1:30:00");
  await page.getByRole("button", { name: "Iniciar sono", exact: true }).click();
  await page.getByRole("button", { name: "Descartar cronômetro" }).click();
  await page.getByRole("button", { name: "Sim, descartar" }).click();
  await expect(page.locator(".entry")).toHaveCount(4);
  await page.reload();
  await expect(page.locator(".entry")).toHaveCount(4);
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.locator("canvas")).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBeTruthy();
  await page.screenshot({
    path: "test-results/elo-care-mobile.png",
    fullPage: true,
    animations: "disabled",
  });
});
test("keyboard controls isolate structures and reveal a hidden endometrium", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.locator("canvas")).toBeVisible();
  await page
    .getByRole("button", { name: "Ocultar corte", exact: true })
    .click();
  await page.getByRole("button", { name: "Endométrio", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Ocultar corte", exact: true }),
  ).toBeVisible();
  const before = await page.locator("canvas").screenshot();
  await page
    .getByRole("button", { name: "Isolar estrutura selecionada" })
    .focus();
  await page.keyboard.press("Enter");
  await expect(
    page.getByRole("button", { name: "Mostrar todas as estruturas" }),
  ).toHaveAttribute("aria-pressed", "true");
  const after = await page.locator("canvas").screenshot();
  expect(before.equals(after)).toBeFalsy();
  await page.getByRole("button", { name: "Aproximar modelo 3D" }).click();
  await page.getByRole("button", { name: "Girar modelo 3D" }).click();
  await page.screenshot({
    path: "test-results/elo-3d-explore.png",
    fullPage: true,
  });
});
test("mobile menu, explicit transfer date and responsive layout", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.getByRole("button", { name: "Ajustar minha jornada" }).click();
  await page.getByLabel("Etapa do tratamento").selectOption("waiting");
  await page.getByLabel("Data da transferência").fill("2026-12-04");
  await page.getByRole("button", { name: "Salvar meu momento" }).click();
  await expect(page.locator(".moment-card")).toContainText("embrião D5");
  await page.getByRole("button", { name: "Abrir menu" }).click();
  await page
    .getByRole("button", { name: "Meu bebê Os primeiros encontros" })
    .click();
  await expect(
    page.getByRole("heading", { name: "Pequenos momentos. Grandes elos." }),
  ).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBeTruthy();
  await page.screenshot({
    path: "test-results/elo-mobile.png",
    fullPage: true,
  });
});
test("desktop screenshot and real WebGL output", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1100 });
  await page.goto("/");
  await expect(page.locator("canvas")).toBeVisible();
  expect(
    await page
      .locator("canvas")
      .evaluate((c: HTMLCanvasElement) => !!c.getContext("webgl2")),
  ).toBeTruthy();
  await page.screenshot({
    path: "test-results/elo-desktop.png",
    fullPage: true,
  });
});
