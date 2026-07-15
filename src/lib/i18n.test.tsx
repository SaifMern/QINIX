import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { I18nProvider, useI18n } from "./i18n";

function LanguageHarness() {
  const { lang, setLang } = useI18n();
  return (
    <div>
      <p>Welcome back</p>
      <span data-testid="language-code" data-no-translate>{lang}</span>
      <button type="button" data-no-translate onClick={() => setLang("zh")}>Chinese</button>
      <button type="button" data-no-translate onClick={() => setLang("de")}>German</button>
      <button type="button" data-no-translate onClick={() => setLang("en")}>English</button>
    </div>
  );
}

describe("local application i18n", () => {
  beforeEach(() => {
    window.localStorage.clear();
    document.documentElement.lang = "en";
  });

  it("translates rendered content locally and restores English", async () => {
    render(
      <I18nProvider>
        <LanguageHarness />
      </I18nProvider>,
    );

    fireEvent.click(screen.getByRole("button", { name: "Chinese" }));
    await waitFor(() => expect(screen.getByText("欢迎回来")).toBeInTheDocument());
    expect(document.documentElement.lang).toBe("zh");
    expect(window.localStorage.getItem("qinix.lang")).toBe("zh");

    fireEvent.click(screen.getByRole("button", { name: "English" }));
    await waitFor(() => expect(screen.getByText("Welcome back")).toBeInTheDocument());
    expect(document.documentElement.lang).toBe("en");
  });

  it("persists a selected language for the next provider mount", async () => {
    window.localStorage.setItem("qinix.lang", "de");
    render(
      <I18nProvider>
        <LanguageHarness />
      </I18nProvider>,
    );

    await waitFor(() => expect(screen.getByText("Willkommen zurück")).toBeInTheDocument());
    expect(screen.getByTestId("language-code")).toHaveTextContent("de");
  });
});
