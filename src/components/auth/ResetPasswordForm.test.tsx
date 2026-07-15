import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { ResetPasswordForm } from "./ResetPasswordForm";

const mockUpdateUser = vi.fn();
const mockToast = vi.fn();

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    auth: {
      updateUser: (...args: any[]) => mockUpdateUser(...args),
    },
  },
}));

vi.mock("@/hooks/use-toast", () => ({
  useToast: () => ({ toast: mockToast }),
}));

const renderForm = () =>
  render(
    <MemoryRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <ResetPasswordForm onComplete={vi.fn()} />
    </MemoryRouter>
  );

describe("ResetPasswordForm", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUpdateUser.mockReset();
  });

  it("renders the form correctly", () => {
    renderForm();
    expect(screen.getByText("Set a new password")).toBeInTheDocument();
    expect(screen.getByLabelText("New Password")).toBeInTheDocument();
    expect(screen.getByLabelText("Confirm Password")).toBeInTheDocument();
  });

  it("validates password complexity", async () => {
    renderForm();
    fireEvent.change(screen.getByLabelText("New Password"), { target: { value: "weak" } });
    fireEvent.change(screen.getByLabelText("Confirm Password"), { target: { value: "weak" } });
    fireEvent.submit(screen.getByText("Update password").closest("form")!);
    await waitFor(() => {
      expect(screen.getByText("Password must be at least 8 characters")).toBeInTheDocument();
    });
  });

  it("rejects common passwords", async () => {
    renderForm();
    fireEvent.change(screen.getByLabelText("New Password"), { target: { value: "password123" } });
    fireEvent.change(screen.getByLabelText("Confirm Password"), { target: { value: "password123" } });
    fireEvent.submit(screen.getByText("Update password").closest("form")!);
    await waitFor(() => {
      expect(screen.getByText(/too common/)).toBeInTheDocument();
    });
  });

  it("validates password match", async () => {
    renderForm();
    fireEvent.change(screen.getByLabelText("New Password"), { target: { value: "StrongP@ss1" } });
    fireEvent.change(screen.getByLabelText("Confirm Password"), { target: { value: "Different@1" } });
    fireEvent.submit(screen.getByText("Update password").closest("form")!);
    await waitFor(() => {
      expect(screen.getByText("Passwords do not match")).toBeInTheDocument();
    });
  });

  it("submits successfully", async () => {
    mockUpdateUser.mockResolvedValue({ error: null });
    renderForm();
    fireEvent.change(screen.getByLabelText("New Password"), { target: { value: "StrongP@ss1" } });
    fireEvent.change(screen.getByLabelText("Confirm Password"), { target: { value: "StrongP@ss1" } });
    fireEvent.submit(screen.getByText("Update password").closest("form")!);
    await waitFor(() => {
      expect(mockUpdateUser).toHaveBeenCalledWith({ password: "StrongP@ss1" });
    });
    await waitFor(() => {
      expect(screen.getByText("Password updated!")).toBeInTheDocument();
    });
  });

  it("handles API error", async () => {
    mockUpdateUser.mockResolvedValue({ error: { message: "Session expired" } });
    renderForm();
    fireEvent.change(screen.getByLabelText("New Password"), { target: { value: "StrongP@ss1" } });
    fireEvent.change(screen.getByLabelText("Confirm Password"), { target: { value: "StrongP@ss1" } });
    fireEvent.submit(screen.getByText("Update password").closest("form")!);
    await waitFor(() => {
      expect(mockToast).toHaveBeenCalledWith(expect.objectContaining({ variant: "destructive" }));
    });
  });

  it("requires uppercase letter", async () => {
    renderForm();
    fireEvent.change(screen.getByLabelText("New Password"), { target: { value: "lowercase1!" } });
    fireEvent.change(screen.getByLabelText("Confirm Password"), { target: { value: "lowercase1!" } });
    fireEvent.submit(screen.getByText("Update password").closest("form")!);
    await waitFor(() => {
      expect(screen.getByText("Password must contain at least one uppercase letter")).toBeInTheDocument();
    });
  });

  it("requires special character", async () => {
    renderForm();
    fireEvent.change(screen.getByLabelText("New Password"), { target: { value: "NoSpecial1A" } });
    fireEvent.change(screen.getByLabelText("Confirm Password"), { target: { value: "NoSpecial1A" } });
    fireEvent.submit(screen.getByText("Update password").closest("form")!);
    await waitFor(() => {
      expect(screen.getByText("Password must contain at least one special character")).toBeInTheDocument();
    });
  });
});
