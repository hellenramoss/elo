import { test, expect } from "@playwright/test";
test("cycle expenses remain separate, editable and exportable across reloads", async ({
  page,
}) => {
  await page.goto("/");
  await page
    .getByRole("button", { name: "Registrar despesa", exact: true })
    .click();
  await page
    .getByRole("textbox", { name: "Detalhes", exact: true })
    .fill("Medicamentos fictícios");
  await page.getByLabel("Valor gasto (R$)", { exact: true }).fill("1.234,56");
  await page
    .getByRole("button", { name: "Salvar registro", exact: true })
    .click();
  await expect(page.getByTestId("expense-total")).toContainText("1.234,56");
  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "Exportar despesas em CSV" }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe("elo-despesas-pre.csv");
  await page.getByRole("button", { name: "Ajustar minha jornada" }).click();
  await page.getByLabel("Etapa do tratamento").selectOption("waiting");
  await page
    .getByLabel("Data da transferência", { exact: true })
    .fill("2026-12-04");
  await page
    .getByLabel("Data do beta orientada pela clínica")
    .fill("2026-12-14");
  await page
    .getByRole("button", { name: "Salvar meu momento", exact: true })
    .click();
  await page.getByRole("button", { name: "Novo ciclo", exact: true }).click();
  await page
    .getByLabel("Nome do ciclo", { exact: true })
    .fill("Segunda tentativa");
  await page
    .getByRole("combobox", { name: "Resultado informado", exact: true })
    .selectOption("positive");
  await page.getByRole("button", { name: "Salvar ciclo", exact: true }).click();
  const secondId = await page
    .getByRole("combobox", { name: "Ciclo em foco", exact: true })
    .inputValue();
  await expect(page.locator(".entry")).toHaveCount(0);
  await expect(page.getByTestId("expense-total")).toContainText("0,00");
  await expect(page.getByLabel("Ciclos de FIV")).toContainText(
    "Beta positivo informado",
  );
  await page.getByRole("button", { name: "Ajustar minha jornada" }).click();
  await expect(
    page.getByLabel("Data de início desta etapa", { exact: true }),
  ).toHaveValue("");
  await page.getByLabel("Etapa do tratamento").selectOption("waiting");
  await expect(
    page.getByLabel("Data do beta orientada pela clínica"),
  ).toHaveValue("");
  await page
    .getByRole("button", { name: "Salvar meu momento", exact: true })
    .click();
  await page
    .getByRole("combobox", { name: "Ciclo em foco", exact: true })
    .selectOption({ label: "Primeiro ciclo" });
  await expect(page.locator(".entry")).toHaveCount(1);
  await page
    .getByRole("button", { name: /Editar registro de Despesa/ })
    .click();
  await expect(
    page.getByLabel("Valor gasto (R$)", { exact: true }),
  ).toHaveValue("1234,56");
  await page
    .getByRole("combobox", { name: "Ciclo deste registro", exact: true })
    .selectOption(secondId);
  await page
    .getByRole("button", { name: "Salvar alterações", exact: true })
    .click();
  await expect(page.locator(".entry")).toHaveCount(0);
  await page
    .getByRole("combobox", { name: "Ciclo em foco", exact: true })
    .selectOption(secondId);
  await expect(page.getByTestId("expense-total")).toContainText("1.234,56");
  await page
    .getByRole("button", { name: /Editar registro de Despesa/ })
    .click();
  await page.getByLabel("Valor gasto (R$)", { exact: true }).fill("0");
  await page
    .getByRole("button", { name: "Salvar alterações", exact: true })
    .click();
  await expect(page.getByLabel("Resumo de despesas")).toContainText(
    "1 registros com valor informado",
  );
  await page.reload();
  await expect(page.locator(".entry .record-cost")).toContainText("0,00");
  await page
    .getByRole("button", { name: /Editar registro de Despesa/ })
    .click();
  await page.getByLabel("Valor gasto (R$)", { exact: true }).fill("");
  await page
    .getByRole("button", { name: "Salvar alterações", exact: true })
    .click();
  await expect(page.getByLabel("Resumo de despesas")).toContainText(
    "0 registros com valor informado",
  );
  await page.setViewportSize({ width: 390, height: 844 });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBeTruthy();
});
test("cost field is available in pregnancy and baby records", async ({
  page,
}) => {
  await page.goto("/");
  for (const name of ["Minha gravidez", "Meu bebê"]) {
    await page.getByRole("button", { name: new RegExp(name) }).click();
    await page
      .getByRole("button", { name: "Registrar despesa", exact: true })
      .click();
    await page
      .getByRole("textbox", { name: "Detalhes", exact: true })
      .fill("Despesa fictícia");
    await page.getByLabel("Valor gasto (R$)", { exact: true }).fill("10,50");
    await page
      .getByRole("button", { name: "Salvar registro", exact: true })
      .click();
    await expect(page.getByTestId("expense-total")).toContainText("10,50");
  }
});
test("legacy IVF history is preserved without guessed costs or attempts", async ({
  page,
}) => {
  await page.addInitScript(() =>
    localStorage.setItem(
      "elo.prototype.v1",
      JSON.stringify({
        version: 2,
        settings: {
          phase: "pre",
          stage: "waiting",
          reference: "2026-12-04",
          embryoDay: 5,
          betaDate: "2026-12-14",
          pregnancyReference: "",
          birthDate: "",
        },
        entries: [
          {
            id: "legacy",
            phase: "pre",
            kind: "Consulta",
            date: "2026-12-07",
            time: "12:00",
            detail: "Consulta antiga fictícia",
            note: "Nota preservada",
            createdAt: "2026-12-07T12:00:00Z",
          },
        ],
        activeTimer: null,
      }),
    ),
  );
  await page.goto("/");
  await expect(
    page.getByRole("combobox", { name: "Ciclo em foco", exact: true }),
  ).toContainText("Histórico anterior");
  await expect(page.locator(".entry")).toContainText(
    "Consulta antiga fictícia",
  );
  await expect(page.locator(".entry .record-cost")).toHaveCount(0);
  await expect(page.getByLabel("Resumo de despesas")).toContainText(
    "0 registros com valor informado",
  );
  await page
    .getByRole("button", { name: /Editar registro de Consulta/ })
    .click();
  await expect(
    page.getByLabel("Valor gasto (R$)", { exact: true }),
  ).toHaveValue("");
  await expect(page.getByLabel("Uma nota para lembrar")).toHaveValue(
    "Nota preservada",
  );
});
