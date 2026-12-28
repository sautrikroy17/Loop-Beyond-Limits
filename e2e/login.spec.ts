import { test, expect } from "@playwright/test";
test.beforeEach(async ({page})=>{
  await page.route("**/*",route => route.request().url().startsWith("http://127.0.0.1:4175") ? route.continue() : route.abort());
});
test("renders login and guest option",async({page})=>{
  await page.goto("/login");
  await expect(page.getByRole("button",{name:"Continue with Google"})).toBeVisible();
  await expect(page.getByRole("button",{name:"Listen as Guest"})).toBeVisible();
});
test("guest login navigates to home",async({page})=>{
  await page.goto("/login");
  await page.getByRole("button",{name:"Listen as Guest"}).click();
  await expect(page).toHaveURL("http://127.0.0.1:4175/");
});
