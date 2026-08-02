import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ThemeProvider } from "next-themes";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { ThemeToggle } from "@/components/reader/theme-toggle";

function renderToggle(theme = "light") {
  return render(
    <ThemeProvider
      attribute="class"
      defaultTheme={theme}
      enableSystem={false}
      disableTransitionOnChange
    >
      <ThemeToggle />
    </ThemeProvider>,
  );
}

describe("ThemeToggle", () => {
  beforeEach(() => {
    document.documentElement.classList.remove("dark", "light");
    localStorage.clear();
  });

  afterEach(() => {
    cleanup();
  });

  it("exposes an accessible name for the resolved theme after mount", async () => {
    renderToggle("light");

    expect(
      await screen.findByRole("button", { name: /switch to dark theme/i }),
    ).toBeInTheDocument();
  });

  it("toggles the dark class on the document element", async () => {
    const user = userEvent.setup();
    renderToggle("light");

    const button = await screen.findByRole("button", {
      name: /switch to dark theme/i,
    });
    await user.click(button);

    await waitFor(() => {
      expect(document.documentElement.classList.contains("dark")).toBe(true);
    });

    await user.click(
      screen.getByRole("button", { name: /switch to light theme/i }),
    );

    await waitFor(() => {
      expect(document.documentElement.classList.contains("dark")).toBe(false);
    });
  });
});
