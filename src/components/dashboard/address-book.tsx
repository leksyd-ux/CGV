"use client";

import { useRef, useState, type FormEvent } from "react";
import type {
  DeliveryAreaOption,
  DeliveryZoneOption,
} from "@/components/onboarding/types";
import { DashboardModal } from "@/components/dashboard/dashboard-modal";
import { Button } from "@/components/ui/button";
import { Heading } from "@/components/ui/heading";
import { TextInput } from "@/components/ui/input";
import { shakeInvalidFields } from "@/components/ui/invalid-feedback";
import { Text } from "@/components/ui/text";
import {
  createAddressAction,
  deleteAddressAction,
  setDefaultAddressAction,
  updateAddressAction,
} from "@/features/addresses/actions";
import { MAX_ADDRESSES_PER_USER } from "@/features/addresses/constants";
import { addressInputSchema } from "@/features/addresses/schemas";
import type { UserAddressView } from "@/features/addresses/types";
import { collectFieldErrors, type FieldErrors } from "@/lib/validation";

type FormFields = {
  label: string;
  area: string;
  areaId: string;
  street: string;
  landmark: string;
  phone: string;
  zoneId: string;
};

type AddressBookProps = {
  initialAddresses: UserAddressView[];
  zones: DeliveryZoneOption[];
  areas?: DeliveryAreaOption[];
  defaultPhone: string;
};

function firstArea(
  zoneId: string,
  areas: DeliveryAreaOption[],
): DeliveryAreaOption | undefined {
  return areas.find((area) => area.zoneId === zoneId);
}

function emptyFields(
  zones: DeliveryZoneOption[],
  phone: string,
  areas: DeliveryAreaOption[],
): FormFields {
  const zoneId = zones[0]?.id ?? "";
  const area = firstArea(zoneId, areas);
  return {
    label: "",
    area: area?.name ?? "",
    areaId: area?.id ?? "",
    street: "",
    landmark: "",
    phone,
    zoneId,
  };
}

const DANGER_BUTTON_CLASSES =
  "inline-flex min-h-[44px] items-center justify-center rounded-medium px-base-spacing font-body text-label-large text-error transition-colors hover:bg-error-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-surface disabled:cursor-not-allowed disabled:text-disabled-text";

export function AddressBook({
  initialAddresses,
  zones,
  areas = [],
  defaultPhone,
}: AddressBookProps) {
  const formRef = useRef<HTMLDivElement>(null);
  const [addresses, setAddresses] = useState(initialAddresses);
  const [mode, setMode] = useState<"list" | "form">("list");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [fields, setFields] = useState<FormFields>(() =>
    emptyFields(zones, defaultPhone, areas),
  );
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);

  const canAdd = zones.length > 0 && addresses.length < MAX_ADDRESSES_PER_USER;

  function setField(key: keyof FormFields, value: string): void {
    setFields((previous) => ({ ...previous, [key]: value }));
    setFormError(null);
    setFieldErrors((previous) => {
      if (!previous[key]) return previous;
      const next = { ...previous };
      delete next[key];
      return next;
    });
  }

  function zoneAreasFor(zoneId: string): DeliveryAreaOption[] {
    return areas.filter((area) => area.zoneId === zoneId);
  }

  function changeZone(zoneId: string): void {
    const area = firstArea(zoneId, areas);
    setFields((previous) => ({
      ...previous,
      zoneId,
      areaId: area?.id ?? "",
      area: area?.name ?? "",
    }));
    setFormError(null);
    setFieldErrors((previous) => {
      const next = { ...previous };
      delete next.zoneId;
      delete next.areaId;
      delete next.area;
      return next;
    });
  }

  function changeArea(areaId: string): void {
    const area = areas.find((item) => item.id === areaId);
    setFields((previous) => ({
      ...previous,
      areaId,
      area: area?.name ?? previous.area,
    }));
    setFormError(null);
    setFieldErrors((previous) => {
      const next = { ...previous };
      delete next.areaId;
      delete next.area;
      return next;
    });
  }

  function startCreate(): void {
    setFields(emptyFields(zones, defaultPhone, areas));
    setEditingId(null);
    setFieldErrors({});
    setFormError(null);
    setStatus(null);
    setMode("form");
  }

  function startEdit(address: UserAddressView): void {
    setFields({
      label: address.label,
      area: address.area,
      areaId: address.areaId ?? "",
      street: address.street,
      landmark: address.landmark ?? "",
      phone: address.phone,
      zoneId: address.zoneId,
    });
    setEditingId(address.id);
    setFieldErrors({});
    setFormError(null);
    setStatus(null);
    setMode("form");
  }

  function cancelForm(): void {
    setMode("list");
    setEditingId(null);
    setFieldErrors({});
    setFormError(null);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setFormError(null);

    const parsed = addressInputSchema.safeParse(fields);
    if (!parsed.success) {
      const { fieldErrors: errors, formError: message } = collectFieldErrors(
        parsed.error.issues,
      );
      setFieldErrors(errors);
      setFormError(message);
      requestAnimationFrame(() => shakeInvalidFields(formRef.current));
      return;
    }
    setFieldErrors({});

    setPending(true);
    try {
      const result =
        editingId === null
          ? await createAddressAction(parsed.data)
          : await updateAddressAction({
              addressId: editingId,
              ...parsed.data,
            });

      if (!result.ok) {
        setFormError(result.error);
        return;
      }

      setAddresses(result.data);
      setStatus(editingId === null ? "Address saved." : "Address updated.");
      setMode("list");
      setEditingId(null);
    } finally {
      setPending(false);
    }
  }

  async function handleDelete(addressId: string) {
    if (pending) return;
    setFormError(null);
    setPending(true);
    try {
      const result = await deleteAddressAction({ addressId });
      if (!result.ok) {
        setFormError(result.error);
        return;
      }
      setAddresses(result.data);
      setStatus("Address removed.");
      setConfirmDeleteId(null);
    } finally {
      setPending(false);
    }
  }

  async function handleSetDefault(addressId: string) {
    if (pending) return;
    setFormError(null);
    setPending(true);
    try {
      const result = await setDefaultAddressAction({ addressId });
      if (!result.ok) {
        setFormError(result.error);
        return;
      }
      setAddresses(result.data);
      setStatus("Default address updated.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="flex flex-col gap-base-spacing">
      <div className="flex flex-wrap items-end justify-between gap-small-spacing">
        <div className="flex flex-col gap-extra-small-spacing">
          <Heading as="h2" size="title-large">
            Saved addresses
          </Heading>
          <Text variant="body-small" tone="muted">
            {addresses.length} of {MAX_ADDRESSES_PER_USER} used
          </Text>
        </div>
        {mode === "list" ? (
          <Button
            type="button"
            variant="secondary"
            onClick={startCreate}
            disabled={!canAdd || pending}
            aria-describedby={canAdd ? undefined : "addresses-add-reason"}
          >
            Add address
          </Button>
        ) : null}
      </div>

      {mode === "list" && !canAdd ? (
        <Text id="addresses-add-reason" variant="body-small" tone="muted">
          {zones.length === 0
            ? "Delivery areas are not set up yet."
            : `You can save up to ${MAX_ADDRESSES_PER_USER} addresses. Delete one to add another.`}
        </Text>
      ) : null}

      {formError ? (
        <div
          role="alert"
          className="rounded-medium border border-error bg-error-container px-medium-spacing py-small-spacing"
        >
          <Text variant="body-small" className="text-on-error-container">
            {formError}
          </Text>
        </div>
      ) : null}

      {status ? (
        <div role="status" aria-live="polite">
          <Text variant="body-small" tone="success">
            {status}
          </Text>
        </div>
      ) : null}

      <DashboardModal
        open={mode === "form"}
        onClose={cancelForm}
        title={editingId ? "Edit address" : "Add address"}
        description="Choose an area, then add the street and contact details."
        variant="drawer"
      >
        <div ref={formRef}>
          <form
            onSubmit={handleSubmit}
            className="flex flex-col gap-base-spacing"
            noValidate
          >

              <div className="flex flex-col gap-extra-small-spacing">
                <label
                  htmlFor="address-zone"
                  className="font-body text-label-large text-text"
                >
                  Delivery area
                </label>
                <select
                  id="address-zone"
                  value={fields.zoneId}
                  onChange={(event) => changeZone(event.target.value)}
                  aria-invalid={fieldErrors.zoneId ? true : undefined}
                  aria-describedby={
                    fieldErrors.zoneId ? "address-zone-error" : undefined
                  }
                  className={`min-h-[44px] w-full rounded-medium border bg-background px-medium-spacing py-small-spacing font-body text-body-medium text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 ${
                    fieldErrors.zoneId ? "border-error" : "border-outline"
                  }`}
                >
                  {zones.map((zone) => (
                    <option key={zone.id} value={zone.id}>
                      {zone.name}
                    </option>
                  ))}
                </select>
                {fieldErrors.zoneId ? (
                  <p
                    id="address-zone-error"
                    role="alert"
                    className="font-body text-body-small text-error"
                  >
                    {fieldErrors.zoneId}
                  </p>
                ) : null}
              </div>

              <TextInput
                id="address-label"
                label="Label"
                hint="For example: Home or Office"
                value={fields.label}
                onChange={(event) => setField("label", event.target.value)}
                error={fieldErrors.label}
                required
              />
              {zoneAreasFor(fields.zoneId).length > 0 ? (
                <div className="flex flex-col gap-extra-small-spacing">
                  <label
                    htmlFor="address-area-select"
                    className="font-body text-label-large text-text"
                  >
                    Local Government Area (LGA)
                  </label>
                  <select
                    id="address-area-select"
                    value={fields.areaId}
                    onChange={(event) => changeArea(event.target.value)}
                    aria-invalid={fieldErrors.areaId ? true : undefined}
                    aria-describedby={
                      fieldErrors.areaId ? "address-area-error" : undefined
                    }
                    className={`min-h-[44px] w-full rounded-medium border bg-background px-medium-spacing py-small-spacing font-body text-body-medium text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 ${
                      fieldErrors.areaId ? "border-error" : "border-outline"
                    }`}
                  >
                    {zoneAreasFor(fields.zoneId).map((area) => (
                      <option key={area.id} value={area.id}>
                        {area.name}
                      </option>
                    ))}
                  </select>
                  {fieldErrors.areaId ? (
                    <p
                      id="address-area-error"
                      role="alert"
                      className="font-body text-body-small text-error"
                    >
                      {fieldErrors.areaId}
                    </p>
                  ) : null}
                </div>
              ) : (
                <TextInput
                  id="address-area"
                  name="area"
                  autoComplete="address-level2"
                  label="Local Government Area (LGA)"
                  value={fields.area}
                  onChange={(event) => setField("area", event.target.value)}
                  error={fieldErrors.area}
                  required
                />
              )}
              <TextInput
                id="address-street"
                name="street"
                autoComplete="street-address"
                label="Street address"
                value={fields.street}
                onChange={(event) => setField("street", event.target.value)}
                error={fieldErrors.street}
                required
              />
              <TextInput
                id="address-landmark"
                label="Landmark (optional)"
                value={fields.landmark}
                onChange={(event) => setField("landmark", event.target.value)}
                error={fieldErrors.landmark}
              />
              <TextInput
                id="address-phone"
                name="phone"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                label="Delivery contact phone (optional)"
                hint="Nigerian number starting with +234"
                value={fields.phone}
                onChange={(event) => setField("phone", event.target.value)}
                error={fieldErrors.phone}
              />

              <div className="flex flex-wrap items-center gap-small-spacing">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={cancelForm}
                  disabled={pending}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  disabled={pending}
                  className="ml-auto"
                >
                  {pending
                    ? "Saving..."
                    : editingId
                      ? "Save address"
                      : "Add address"}
                </Button>
              </div>
            </form>
        </div>
      </DashboardModal>

      {addresses.length === 0 ? (
        <div className="rounded-large border border-dashed border-outline-variant bg-surface px-extra-large-spacing py-very-large-spacing text-center">
          <Text variant="title-medium">No saved addresses.</Text>
          <Text variant="body-medium" tone="muted" className="mt-small-spacing">
            Add an address to use at checkout.
          </Text>
        </div>
      ) : (
        <ul className="grid gap-base-spacing md:grid-cols-2">
          {addresses.map((address) => (
            <li key={address.id} className="h-full">
              <article className="flex h-full flex-col gap-base-spacing rounded-large border border-outline-variant bg-surface p-large-spacing">
                <div className="flex flex-col gap-extra-small-spacing">
                  <span className="flex flex-wrap items-center gap-small-spacing font-body text-label-medium text-text-muted">
                    {address.label}
                    {address.isDefault ? (
                      <span className="rounded-small bg-primary-container px-small-spacing py-extra-small-spacing font-body text-label-small text-on-primary-container">
                        Default
                      </span>
                    ) : null}
                  </span>
                  <span className="font-body text-title-medium text-text">
                    {address.street}
                  </span>
                  <span className="font-body text-body-small text-text-muted">
                    {address.areaName ?? address.area}
                    {address.landmark ? ` · ${address.landmark}` : ""}
                  </span>
                  <span className="font-body text-body-small text-text-muted">
                    {address.phone
                      ? `${address.zone.name} · ${address.phone}`
                      : address.zone.name}
                  </span>
                </div>

                <div className="mt-auto flex flex-wrap items-center gap-small-spacing">
                  {confirmDeleteId === address.id ? (
                    <>
                      <Text variant="body-small" tone="error">
                        Delete this address?
                      </Text>
                      <Button
                        type="button"
                        variant="secondary"
                        onClick={() => setConfirmDeleteId(null)}
                        disabled={pending}
                      >
                        Cancel
                      </Button>
                      <button
                        type="button"
                        onClick={() => handleDelete(address.id)}
                        disabled={pending}
                        className={DANGER_BUTTON_CLASSES}
                      >
                        {pending ? "Deleting..." : "Delete"}
                      </button>
                    </>
                  ) : (
                    <>
                      {!address.isDefault ? (
                        <Button
                          type="button"
                          variant="secondary"
                          onClick={() => void handleSetDefault(address.id)}
                          disabled={pending}
                        >
                          Set default
                        </Button>
                      ) : null}
                      <Button
                        type="button"
                        variant="secondary"
                        onClick={() => startEdit(address)}
                        disabled={pending}
                      >
                        Edit
                      </Button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(address.id)}
                        disabled={pending}
                        className={DANGER_BUTTON_CLASSES}
                      >
                        Delete
                      </button>
                    </>
                  )}
                </div>
              </article>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
