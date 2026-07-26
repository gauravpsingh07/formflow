import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import FormBuilderPage from "./FormBuilderPage";

const mocks = vi.hoisted(() => ({
  createField: vi.fn(),
  deleteField: vi.fn(),
  getForm: vi.fn(),
  listFields: vi.fn(),
  publishForm: vi.fn(),
  reorderFields: vi.fn(),
  unpublishForm: vi.fn(),
  updateField: vi.fn(),
  updateForm: vi.fn(),
}));

vi.mock("react-router-dom", async () => {
  const actual = await vi.importActual("react-router-dom");
  return {
    ...actual,
    useParams: () => ({ formId: "form-1" }),
  };
});

vi.mock("../lib/forms.api", () => ({
  createField: mocks.createField,
  deleteField: mocks.deleteField,
  getForm: mocks.getForm,
  listFields: mocks.listFields,
  publishForm: mocks.publishForm,
  reorderFields: mocks.reorderFields,
  unpublishForm: mocks.unpublishForm,
  updateField: mocks.updateField,
  updateForm: mocks.updateForm,
}));

describe("FormBuilderPage", () => {
  beforeEach(() => {
    mocks.createField.mockReset();
    mocks.deleteField.mockReset();
    mocks.getForm.mockReset();
    mocks.listFields.mockReset();
    mocks.publishForm.mockReset();
    mocks.reorderFields.mockReset();
    mocks.unpublishForm.mockReset();
    mocks.updateField.mockReset();
    mocks.updateForm.mockReset();

    mocks.getForm.mockResolvedValue({
      id: "form-1",
      title: "Welcome Form",
      description: "",
      slug: "welcome-form",
      status: "DRAFT",
      publishedAt: null,
      _count: {
        fields: 0,
        responses: 0,
      },
    });
    mocks.listFields
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([
        {
          id: "field-1",
          formId: "form-1",
          type: "TEXT",
          label: "Short answer",
          required: false,
          order: 1,
          placeholder: "Type here...",
          options: null,
        },
      ]);
    mocks.createField.mockResolvedValue({
      id: "field-1",
    });
  });

  it("adds a text field from the builder actions", async () => {
    render(
      <MemoryRouter>
        <FormBuilderPage />
      </MemoryRouter>
    );

    await screen.findByText("Welcome Form");

    fireEvent.click(screen.getByRole("button", { name: "+ Text" }));

    await waitFor(() => {
      expect(mocks.createField).toHaveBeenCalledWith("form-1", {
        type: "TEXT",
        label: "Short answer",
        placeholder: "Type here...",
        options: null,
      });
    });

    await screen.findAllByText("Short answer");
  });

  it("labels arrow-only reorder controls and reorders the selected field", async () => {
    const fields = [
      {
        id: "field-1",
        formId: "form-1",
        type: "TEXT",
        label: "Participant code",
        required: true,
        order: 1,
        placeholder: "Type here...",
        options: null,
      },
      {
        id: "field-2",
        formId: "form-1",
        type: "DATE",
        label: "Follow-up date",
        required: false,
        order: 2,
        placeholder: null,
        options: null,
      },
    ];
    mocks.listFields.mockReset();
    mocks.listFields.mockResolvedValue(fields);
    mocks.reorderFields.mockResolvedValue([...fields].reverse());

    render(
      <MemoryRouter>
        <FormBuilderPage />
      </MemoryRouter>
    );

    const moveUp = await screen.findByRole("button", {
      name: "Move Participant code up",
    });
    const moveDown = screen.getByRole("button", {
      name: "Move Participant code down",
    });

    expect(moveUp.textContent).toContain("↑");
    expect(moveDown.textContent).toContain("↓");

    const keyEventAllowed = fireEvent.keyDown(moveDown, { key: " " });
    expect(keyEventAllowed).toBe(true);
    expect(mocks.reorderFields).not.toHaveBeenCalled();

    fireEvent.click(moveDown);

    await waitFor(() => {
      expect(mocks.reorderFields).toHaveBeenCalledWith("form-1", [
        "field-2",
        "field-1",
      ]);
    });
  });
});
