import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { HelmetProvider } from "react-helmet-async";
import Auth from "./Auth";

const mockSignUp = vi.fn();
const mockSignInWithPassword = vi.fn();
const mockGetSession = vi.fn();
const mockOnAuthStateChange = vi.fn();
const mockNavigate = vi.fn();
const mockToast = vi.fn();

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    auth: {
      signUp: (...args: any[]) => mockSignUp(...args),
      signInWithPassword: (...args: any[]) => mockSignInWithPassword(...args),
      getSession: () => mockGetSession(),
      onAuthStateChange: (...args: any[]) => mockOnAuthStateChange(...args),
    },
  },
}));

vi.mock("react-router-dom", async () => {
  const actual = await vi.importActual("react-router-dom");
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

vi.mock("@/hooks/use-toast", () => ({
  useToast: () => ({ toast: mockToast }),
}));

const renderAuth = () =>
  render(
    <HelmetProvider>
      <MemoryRouter initialEntries={["/auth"]} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <Auth />
      </MemoryRouter>
    </HelmetProvider>
  );

describe("Auth Page", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetSession.mockResolvedValue({ data: { session: null } });
    mockOnAuthStateChange.mockReturnValue({
      data: { subscription: { unsubscribe: vi.fn() } },
    });
  });

  it("renders sign in form by default", () => {
    renderAuth();
    expect(screen.getByText("Welcome back")).toBeInTheDocument();
    expect(screen.getByText("Sign In")).toBeInTheDocument();
  });

  it("links new customers to the demo request flow", () => {
    renderAuth();
    expect(screen.getByRole("link", { name: "Book a demo" })).toHaveAttribute("href", "/contact");
  });

  it("shows forgot password form", () => {
    renderAuth();
    fireEvent.click(screen.getByText("Forgot password?"));
    expect(screen.getByText("Reset your password")).toBeInTheDocument();
  });

  it("validates email on sign in", async () => {
    renderAuth();
    fireEvent.change(screen.getByLabelText("Email"), { target: { value: "bad" } });
    fireEvent.change(screen.getByLabelText("Password"), { target: { value: "pass" } });
    fireEvent.submit(screen.getByText("Sign In").closest("form")!);
    await waitFor(() => {
      expect(screen.getByText("Please enter a valid email address")).toBeInTheDocument();
    });
  });

  it("validates empty password on sign in", async () => {
    renderAuth();
    fireEvent.change(screen.getByLabelText("Email"), { target: { value: "test@test.com" } });
    fireEvent.submit(screen.getByText("Sign In").closest("form")!);
    await waitFor(() => {
      expect(screen.getByText("Please enter your password")).toBeInTheDocument();
    });
  });

  it("calls signInWithPassword on valid signin", async () => {
    mockSignInWithPassword.mockResolvedValue({ error: null });
    renderAuth();
    fireEvent.change(screen.getByLabelText("Email"), { target: { value: "test@test.com" } });
    fireEvent.change(screen.getByLabelText("Password"), { target: { value: "mypassword" } });
    fireEvent.submit(screen.getByText("Sign In").closest("form")!);
    await waitFor(() => {
      expect(mockSignInWithPassword).toHaveBeenCalledWith({
        email: "test@test.com",
        password: "mypassword",
      });
    });
  });

  it("shows error toast on invalid credentials", async () => {
    mockSignInWithPassword.mockResolvedValue({ error: { message: "Invalid login credentials" } });
    renderAuth();
    fireEvent.change(screen.getByLabelText("Email"), { target: { value: "test@test.com" } });
    fireEvent.change(screen.getByLabelText("Password"), { target: { value: "wrong" } });
    fireEvent.submit(screen.getByText("Sign In").closest("form")!);
    await waitFor(() => {
      expect(mockToast).toHaveBeenCalledWith(expect.objectContaining({
        title: "Invalid credentials",
        variant: "destructive",
      }));
    });
  });

  it("redirects to dashboard if session exists", async () => {
    mockGetSession.mockResolvedValue({ data: { session: { user: { id: "123" } } } });
    renderAuth();
    await waitFor(() => {
      expect(mockNavigate).toHaveBeenCalledWith("/dashboard");
    });
  });

  it("has correct autocomplete attributes", () => {
    renderAuth();
    expect(screen.getByLabelText("Email")).toHaveAttribute("autocomplete", "email");
    expect(screen.getByLabelText("Password")).toHaveAttribute("autocomplete", "current-password");
  });

  it("shows back to home link", () => {
    renderAuth();
    expect(screen.getByText("Back to home")).toBeInTheDocument();
  });
});
