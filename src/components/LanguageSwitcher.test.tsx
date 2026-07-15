import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { I18nProvider } from "@/lib/i18n";
import { LanguageSwitcher } from "./LanguageSwitcher";

describe("LanguageSwitcher", () => {
  it("renders a visible brand-themed menu and changes the persisted language", () => {
    window.localStorage.clear();

    render(
      <I18nProvider>
        <LanguageSwitcher />
      </I18nProvider>,
    );

    fireEvent.click(screen.getByRole("button", { name: "Change language" }));

    const menu = screen.getByRole("listbox", { name: "Select language" });
    expect(menu).toHaveClass("bg-[#141414]", "text-white");
    expect(screen.getByRole("option", { name: /ENEnglish/i })).toBeVisible();
    expect(screen.getByRole("option", { name: /DEDeutsch/i })).toBeVisible();
    expect(screen.getByRole("option", { name: /ZH中文/i })).toBeVisible();

    fireEvent.click(screen.getByRole("option", { name: /ZH中文/i }));
    expect(window.localStorage.getItem("qinix.lang")).toBe("zh");
    expect(document.documentElement.lang).toBe("zh");
  });
});
