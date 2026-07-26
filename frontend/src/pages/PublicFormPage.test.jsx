import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import PublicFormPage from "./PublicFormPage";

const mocks = vi.hoisted(() => ({
  getPublicForm: vi.fn(),
  submitPublicForm: vi.fn(),
}));

vi.mock("react-router-dom", async () => {
  const actual = await vi.importActual("react-router-dom");
  return {
    ...actual,
    useParams: () => ({ slug: "community-follow-up" }),
  };
});

vi.mock("../lib/public.api", () => ({
  getPublicForm: mocks.getPublicForm,
  submitPublicForm: mocks.submitPublicForm,
}));

const publicForm = {
  id: "form-1",
  title: "Community follow-up",
  description: "Synthetic demo",
  fields: [
    {
      id: "participant-code",
      type: "TEXT",
      label: "Participant code",
      required: true,
      order: 1,
    },
    {
      id: "follow-up-method",
      type: "RADIO",
      label: "Preferred follow-up method",
      required: true,
      order: 2,
      options: ["Phone", "Email"],
    },
    {
      id: "resource-needs",
      type: "CHECKBOX",
      label: "Resource needs",
      required: false,
      order: 3,
      options: ["Food", "Housing"],
    },
  ],
};

function renderPage() {
  return render(
    <MemoryRouter>
      <PublicFormPage />
    </MemoryRouter>
  );
}

describe("PublicFormPage accessibility", () => {
  beforeEach(() => {
    mocks.getPublicForm.mockReset();
    mocks.submitPublicForm.mockReset();
    mocks.getPublicForm.mockResolvedValue(publicForm);
  });

  it("uses explicit labels and semantic groups for public fields", async () => {
    renderPage();

    await screen.findByText("Community follow-up");

    const textInput = screen.getByLabelText(/Participant code/);
    expect(textInput.id).toBe("field-participant-code");
    expect(textInput.required).toBe(true);

    const radioGroup = screen.getByRole("group", {
      name: /Preferred follow-up method/,
    });
    expect(radioGroup.tagName).toBe("FIELDSET");
    expect(within(radioGroup).getAllByRole("radio")).toHaveLength(2);
    expect(screen.getByLabelText("Phone").id).toBe(
      "field-follow-up-method-option-0"
    );

    const checkboxGroup = screen.getByRole("group", {
      name: /Resource needs/,
    });
    expect(checkboxGroup.tagName).toBe("FIELDSET");
    expect(within(checkboxGroup).getAllByRole("checkbox")).toHaveLength(2);
    expect(screen.getByLabelText("Food").id).toBe(
      "field-resource-needs-option-0"
    );
  });

  it("announces submission errors and associates them with the form", async () => {
    mocks.submitPublicForm.mockRejectedValueOnce(
      new Error("Participant code is required")
    );
    renderPage();

    const textInput = await screen.findByLabelText(/Participant code/);
    fireEvent.change(textInput, { target: { value: "DEMO-001" } });
    fireEvent.submit(
      screen.getByRole("button", { name: "Submit form" }).closest("form")
    );

    await waitFor(() => {
      expect(mocks.submitPublicForm).toHaveBeenCalledOnce();
    });

    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toContain("Participant code is required");
    expect(alert.getAttribute("aria-atomic")).toBe("true");
    expect(
      screen
        .getByRole("button", { name: "Submit form" })
        .closest("form")
        .getAttribute("aria-describedby")
    ).toBe("submission-error");
  });
});
