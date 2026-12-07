import { test, expect } from "@playwright/test";
test("ultrasound measurements, editing and 3D structure focus", async ({
  page,
}) => {
  await page.goto("/");
  await page
    .getByRole("button", { name: "Registrar exame", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Salvar registro", exact: true })
    .click();
  await expect(page.getByRole("alert")).toContainText("pelo menos uma medida");
  await page.getByLabel("Espessura do endométrio (mm)").fill("7.5");
  await page.getByLabel("Folículos do ovário esquerdo (mm)").fill("12,5; 14");
  await page.getByLabel("Folículos do ovário direito (mm)").fill("11; 13,2");
  await page
    .getByRole("button", { name: "Salvar registro", exact: true })
    .click();
  await expect(page.locator(".fertility-metrics")).toContainText("7,5 mm");
  await expect(page.locator(".fertility-metrics")).toContainText("12,5 mm");
  await page.getByRole("button", { name: /Editar registro de Exame/ }).click();
  await expect(
    page.getByLabel("Folículos do ovário esquerdo (mm)"),
  ).toHaveValue("12,5; 14");
  await page.getByLabel("Espessura do endométrio (mm)").fill("8.1");
  await page
    .getByRole("button", { name: "Salvar alterações", exact: true })
    .click();
  await expect(page.locator(".entry")).toHaveCount(1);
  await expect(page.locator(".fertility-metrics")).toContainText("8,1 mm");
  await page
    .getByRole("button", { name: "Registrar exame", exact: true })
    .click();
  await page.getByLabel("Espessura do endométrio (mm)").fill("8.5");
  await page.getByLabel("Folículos do ovário esquerdo (mm)").fill("14,5; 16");
  await page
    .getByRole("button", { name: "Salvar registro", exact: true })
    .click();
  await expect(
    page.getByRole("img", { name: /Histórico de até oito medidas/ }),
  ).toBeVisible();
  await page
    .getByLabel("Exames de FIV")
    .getByRole("button", { name: /^Endométrio/ })
    .click();
  await expect(
    page.getByRole("button", { name: "Endométrio", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await page.reload();
  await expect(page.locator(".entry")).toHaveCount(2);
  await page
    .getByText("Consultar 2 ultrassons registrados", { exact: true })
    .click();
  await expect(page.getByRole("table")).toContainText("8,1 mm");
  await page
    .getByRole("button", { name: "Registrar exame", exact: true })
    .click();
  await page.getByLabel("Tipo de exame").selectOption("other");
  await page
    .getByRole("textbox", { name: "Detalhes", exact: true })
    .fill("Exame de sangue — fictício");
  await page
    .getByRole("button", { name: "Salvar registro", exact: true })
    .click();
  await expect(page.locator(".entry")).toHaveCount(3);
});
test("transfer days, clinic beta date and symptoms retain the selected day", async ({
  page,
}) => {
  await page.clock.install({ time: new Date("2026-12-07T12:00:00Z") });
  await page.goto("/");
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
  await expect(page.getByLabel("Dias após a transferência")).toContainText(
    "Beta em 7 dias",
  );
  await expect(page.getByLabel("Dias após a transferência")).toContainText(
    "D3 APÓS A TRANSFERÊNCIA",
  );
  await page.getByRole("button", { name: "D1 Registro", exact: true }).click();
  await page
    .getByRole("button", { name: "Registrar um sintoma", exact: true })
    .click();
  await expect(
    page.getByRole("textbox", { name: "Data", exact: true }),
  ).toHaveValue("2026-12-05");
  await page
    .getByRole("combobox", { name: "Intensidade", exact: true })
    .selectOption("moderate");
  await page
    .getByRole("textbox", { name: "Detalhes", exact: true })
    .fill("Cólica — fictícia");
  await page
    .getByRole("button", { name: "Salvar registro", exact: true })
    .click();
  await expect(page.locator(".waiting-symptoms")).toContainText(
    "Cólica — fictícia",
  );
  await expect(page.locator(".waiting-symptoms")).toContainText("Moderada");
  await page
    .getByRole("button", { name: "Voltar para hoje", exact: true })
    .click();
  await expect(page.locator(".waiting-symptoms")).toContainText(
    "Nenhum sintoma registrado",
  );
  await page.getByRole("button", { name: "D4 A seguir", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Registrar um sintoma", exact: true }),
  ).toHaveCount(0);
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.locator("canvas")).toBeVisible();
  await page.screenshot({
    path: "test-results/elo-fiv-mobile.png",
    fullPage: true,
    animations: "disabled",
  });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBeTruthy();
});
