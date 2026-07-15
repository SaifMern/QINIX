import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { ForgotPasswordForm } from "./ForgotPasswordForm";

const mockResetPasswordForEmail = vi.fn();
const mockToast = vi.fn();

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    auth: {
      resetPasswordForEmail: (...args: any[]) => mockResetPasswordForEmail(...args),
    },
  },
}));

vi.mock("@/hooks/use-toast", () => ({
  useToast: () => ({ toast: mockToast }),
}));

describe("ForgotPasswordForm", () => {
  const mockOnBack = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    mockResetPasswordForEmail.mockReset();
  });

  it("renders the form correctly", () => {
    render(<ForgotPasswordForm onBack={mockOnBack} />);
    expect(screen.getByText("Reset your password")).toBeInTheDocument();
    expect(screen.getByLabelText("Email")).toBeInTheDocument();
    expect(screen.getByText("Send reset link")).toBeInTheDocument();
  });

  it("shows validation error for invalid email", async () => {
    render(<ForgotPasswordForm onBack={mockOnBack} />);
    fireEvent.change(screen.getByLabelText("Email"), { target: { value: "invalid" } });
    fireEvent.submit(screen.getByText("Send reset link").closest("form")!);
    await waitFor(() => {
      expect(screen.getByText("Please enter a valid email address")).toBeInTheDocument();
    });
  });

  it("submits successfully and shows confirmation", async () => {
    mockResetPasswordForEmail.mockResolvedValue({ error: null });
    render(<ForgotPasswordForm onBack={mockOnBack} />);
    fireEvent.change(screen.getByLabelText("Email"), { target: { value: "test@example.com" } });
    fireEvent.submit(screen.getByText("Send reset link").closest("form")!);
    await waitFor(() => {
      expect(mockResetPasswordForEmail).toHaveBeenCalledWith("test@example.com", expect.any(Object));
    });
    await waitFor(() => {
      expect(screen.getByText("Check your email")).toBeInTheDocument();
    });
  });

  it("handles API error gracefully", async () => {
    mockResetPasswordForEmail.mockRejectedValue(new Error("Rate limit exceeded"));
    render(<ForgotPasswordForm onBack={mockOnBack} />);
    fireEvent.change(screen.getByLabelText("Email"), { target: { value: "test@example.com" } });
    fireEvent.submit(screen.getByText("Send reset link").closest("form")!);
    await waitFor(() => {
      expect(mockToast).toHaveBeenCalledWith(expect.objectContaining({ variant: "destructive" }));
    });
  });

  it("calls onBack when back button is clicked", () => {
    render(<ForgotPasswordForm onBack={mockOnBack} />);
    fireEvent.click(screen.getByText("Back to sign in"));
    expect(mockOnBack).toHaveBeenCalled();
  });
});
