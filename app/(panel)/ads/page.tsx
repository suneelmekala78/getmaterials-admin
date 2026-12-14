"use client";

import { useEffect, useMemo, useState } from "react";
import {
  HiOutlinePlus,
  HiOutlineTrash,
  HiOutlinePencil,
  HiOutlineExternalLink,
} from "react-icons/hi";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import ThumbnailPicker from "@/components/ThumbnailPicker";
import toast from "react-hot-toast";

type AdSlot = {
  key: string;
  label: string;
  page: string;
  surface: string;
  aspect: string;
  recommendedSize: string;
  description: string;
};

type Ad = {
  _id: string;
  title: string;
  imageUrl: string;
  linkUrl?: string;
  placements: string[];
  sortOrder: number;
  isActive: boolean;
  openInNewTab: boolean;
  createdAt: string;
};

const FALLBACK_SLOTS: AdSlot[] = [
  {
    key: "material_detail.below_contributor",
    label: "Material detail — Below contributor",
    page: "Material detail",
    surface: "website",
    aspect: "5/4",
    recommendedSize: "750 × 600",
    description: "Slightly wide sidebar creative under the teacher/contributor card",
  },
];

function emptyForm(defaultSlot: string) {
  return {
    title: "",
    imageUrl: "",
    linkUrl: "",
    placements: [defaultSlot] as string[],
    sortOrder: 0,
    isActive: true,
    openInNewTab: true,
  };
}

function slotLabel(slots: AdSlot[], key: string) {
  return slots.find((slot) => slot.key === key)?.label || key;
}

export default function AdsPage() {
  const [ads, setAds] = useState<Ad[]>([]);
  const [slots, setSlots] = useState<AdSlot[]>(FALLBACK_SLOTS);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [editAd, setEditAd] = useState<Ad | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [form, setForm] = useState(() => emptyForm(FALLBACK_SLOTS[0].key));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const slotsByPage = useMemo(() => {
    const groups = new Map<string, AdSlot[]>();
    for (const slot of slots) {
      const list = groups.get(slot.page) || [];
      list.push(slot);
      groups.set(slot.page, list);
    }
    return Array.from(groups.entries());
  }, [slots]);

  useEffect(() => {
    fetchAds();
  }, []);

  const fetchAds = async () => {
    try {
      const res = await fetch("/api/ads");
      const data = await res.json();
      setAds(data.ads || []);
      if (Array.isArray(data.slots) && data.slots.length) {
        setSlots(data.slots);
      }
    } catch {
      toast.error("Failed to load ads");
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setForm(emptyForm(slots[0]?.key || FALLBACK_SLOTS[0].key));
    setError("");
  };

  const openCreate = () => {
    resetForm();
    setEditAd(null);
    setShowCreate(true);
  };

  const openEdit = (ad: Ad) => {
    setForm({
      title: ad.title || "",
      imageUrl: ad.imageUrl || "",
      linkUrl: ad.linkUrl || "",
      placements: ad.placements?.length
        ? [...ad.placements]
        : [slots[0]?.key || FALLBACK_SLOTS[0].key],
      sortOrder: ad.sortOrder ?? 0,
      isActive: ad.isActive !== false,
      openInNewTab: ad.openInNewTab !== false,
    });
    setError("");
    setEditAd(ad);
    setShowCreate(false);
  };

  const closeForm = () => {
    setShowCreate(false);
    setEditAd(null);
    resetForm();
  };

  const toggleSlot = (value: string) => {
    setForm((prev) => {
      const has = prev.placements.includes(value);
      const placements = has
        ? prev.placements.filter((item) => item !== value)
        : [...prev.placements, value];
      return {
        ...prev,
        placements: placements.length
          ? placements
          : [slots[0]?.key || FALLBACK_SLOTS[0].key],
      };
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSaving(true);

    const payload = {
      title: form.title.trim(),
      imageUrl: form.imageUrl.trim(),
      linkUrl: form.linkUrl.trim() || undefined,
      placements: form.placements,
      sortOrder: Number(form.sortOrder) || 0,
      isActive: form.isActive,
      openInNewTab: form.openInNewTab,
    };

    try {
      const res = await fetch(editAd ? `/api/ads/${editAd._id}` : "/api/ads", {
        method: editAd ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || (editAd ? "Failed to update ad" : "Failed to create ad"));
      } else {
        closeForm();
        fetchAds();
        toast.success(editAd ? "Ad updated" : "Ad created");
      }
    } catch {
      setError("Something went wrong");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    try {
      const res = await fetch(`/api/ads/${deleteId}`, { method: "DELETE" });
      if (res.ok) {
        setAds((prev) => prev.filter((ad) => ad._id !== deleteId));
        toast.success("Ad deleted");
      } else {
        toast.error("Failed to delete ad");
      }
    } catch {
      toast.error("Something went wrong. Please try again.");
    } finally {
      setDeleteId(null);
    }
  };

  const toggleActive = async (id: string, isActive: boolean) => {
    try {
      await fetch(`/api/ads/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !isActive }),
      });
      setAds((prev) =>
        prev.map((ad) => (ad._id === id ? { ...ad, isActive: !isActive } : ad))
      );
    } catch {
      toast.error("Failed to update ad status");
    }
  };

  const formOpen = showCreate || !!editAd;
  const selectedSlotMeta = slots.find((slot) => form.placements.includes(slot.key));

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-violet-200 border-t-violet-600" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold text-slate-900">Ads Management</h1>
          <p className="mt-1 text-sm text-slate-500">
            Assign creatives to named slots across website and app pages. Each slot has a recommended size — add more slots later as placements are finalized.
          </p>
        </div>
        <button
          onClick={openCreate}
          className="inline-flex w-full shrink-0 items-center justify-center gap-2 rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-violet-700 sm:w-auto"
        >
          <HiOutlinePlus className="text-lg" />
          Add Ad
        </button>
      </div>

      <div className="rounded-2xl border border-violet-100 bg-violet-50/70 p-4 text-sm text-violet-900">
        <p className="font-semibold">Slot-based inventory</p>
        <p className="mt-1 text-violet-800/90">
          Example plan: 3 home slots, 1 materials-list slot, 2 material-detail slots, plus app slots.
          Upload one image per creative, then tick every slot where it should appear. Carousel order uses sort order within each slot.
        </p>
      </div>

      {formOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="max-h-[90vh] w-full max-w-lg space-y-4 overflow-y-auto rounded-2xl bg-white p-6">
            <h2 className="text-lg font-bold text-slate-900">
              {editAd ? "Edit Ad" : "Create Ad"}
            </h2>

            <form onSubmit={handleSave} className="space-y-4">
              {error && (
                <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-600">
                  {error}
                </div>
              )}

              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  Title <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={form.title}
                  onChange={(e) => setForm((prev) => ({ ...prev, title: e.target.value }))}
                  required
                  placeholder="e.g. Young Leaders Masterclass"
                  className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm focus:border-violet-500 focus:outline-none"
                />
              </div>

              <ThumbnailPicker
                label="Ad image"
                value={form.imageUrl}
                onChange={(url) => setForm((prev) => ({ ...prev, imageUrl: url }))}
              />
              {selectedSlotMeta ? (
                <p className="text-xs text-slate-500">
                  Recommended for selected slots:{" "}
                  <span className="font-semibold text-slate-700">
                    {selectedSlotMeta.recommendedSize}
                  </span>{" "}
                  (aspect {selectedSlotMeta.aspect})
                </p>
              ) : null}

              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  Click URL (optional)
                </label>
                <input
                  type="url"
                  value={form.linkUrl}
                  onChange={(e) => setForm((prev) => ({ ...prev, linkUrl: e.target.value }))}
                  placeholder="https://..."
                  className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm focus:border-violet-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">
                  Slots <span className="text-red-500">*</span>
                </label>
                <div className="max-h-56 space-y-3 overflow-y-auto rounded-xl border border-slate-100 p-3">
                  {slotsByPage.map(([page, pageSlots]) => (
                    <div key={page}>
                      <p className="mb-1.5 text-[11px] font-bold uppercase tracking-wide text-slate-400">
                        {page}
                      </p>
                      <div className="space-y-1">
                        {pageSlots.map((slot) => (
                          <label
                            key={slot.key}
                            className="flex cursor-pointer items-start gap-2 rounded-lg px-2 py-1.5 text-sm text-slate-700 hover:bg-slate-50"
                          >
                            <input
                              type="checkbox"
                              checked={form.placements.includes(slot.key)}
                              onChange={() => toggleSlot(slot.key)}
                              className="mt-0.5 rounded border-slate-300 text-violet-600 focus:ring-violet-500"
                            />
                            <span>
                              <span className="font-medium">{slot.label}</span>
                              <span className="mt-0.5 block text-[11px] text-slate-400">
                                {slot.recommendedSize} · {slot.surface}
                              </span>
                            </span>
                          </label>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700">
                    Sort order
                  </label>
                  <input
                    type="number"
                    value={form.sortOrder}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        sortOrder: Number(e.target.value) || 0,
                      }))
                    }
                    className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm focus:border-violet-500 focus:outline-none"
                  />
                </div>
                <div className="flex flex-col justify-end gap-2 pb-1">
                  <label className="flex items-center gap-2 text-sm text-slate-700">
                    <input
                      type="checkbox"
                      checked={form.isActive}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, isActive: e.target.checked }))
                      }
                      className="rounded border-slate-300 text-violet-600 focus:ring-violet-500"
                    />
                    Active
                  </label>
                  <label className="flex items-center gap-2 text-sm text-slate-700">
                    <input
                      type="checkbox"
                      checked={form.openInNewTab}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, openInNewTab: e.target.checked }))
                      }
                      className="rounded border-slate-300 text-violet-600 focus:ring-violet-500"
                    />
                    Open link in new tab
                  </label>
                </div>
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={closeForm}
                  className="flex-1 rounded-xl border border-slate-200 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving || !form.imageUrl}
                  className="flex-1 rounded-xl bg-violet-600 py-2.5 text-sm font-medium text-white hover:bg-violet-700 disabled:opacity-50"
                >
                  {saving ? "Saving..." : editAd ? "Save changes" : "Create ad"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {ads.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-200 bg-white p-12 text-center">
          <p className="text-slate-500">No ads yet. Upload a banner and assign it to one or more slots.</p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {ads.map((ad) => (
            <div
              key={ad._id}
              className="overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-sm"
            >
              <div className="aspect-square max-h-64 bg-slate-50 sm:aspect-[16/10]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={ad.imageUrl} alt={ad.title} className="h-full w-full object-cover" />
              </div>
              <div className="space-y-3 p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="truncate font-bold text-slate-900">{ad.title}</h3>
                    <p className="mt-1 text-xs text-slate-500">
                      Order {ad.sortOrder} ·{" "}
                      {(ad.placements || [])
                        .map((key) => slotLabel(slots, key))
                        .join(" · ") || "—"}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleActive(ad._id, ad.isActive)}
                    className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold ${
                      ad.isActive
                        ? "bg-emerald-50 text-emerald-700"
                        : "bg-slate-100 text-slate-500"
                    }`}
                  >
                    {ad.isActive ? "Active" : "Off"}
                  </button>
                </div>

                {ad.linkUrl ? (
                  <a
                    href={ad.linkUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-violet-600 hover:underline"
                  >
                    Open link <HiOutlineExternalLink />
                  </a>
                ) : (
                  <p className="text-xs text-slate-400">No click URL</p>
                )}

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => openEdit(ad)}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <HiOutlinePencil /> Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteId(ad._id)}
                    className="inline-flex items-center justify-center rounded-xl border border-red-100 px-3 py-2 text-sm font-semibold text-red-600 hover:bg-red-50"
                  >
                    <HiOutlineTrash />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={!!deleteId}
        title="Delete ad"
        message="Are you sure you want to permanently delete this ad?"
        confirmLabel="Delete"
        variant="danger"
        onConfirm={handleDelete}
        onCancel={() => setDeleteId(null)}
      />
    </div>
  );
}
