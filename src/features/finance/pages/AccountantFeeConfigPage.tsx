/**
 * AccountantFeeConfigPage
 * Gives the Accountant role direct access to:
 *   • Fee Types  — view all + create new
 *   • Fee Structure — view per-grade assignments
 *
 * Permission gate: finance.fees.manage
 * Route: /fee-config
 */
import { useState } from "react";
import {
  BadgeDollarSign, ChevronRight, FilePlus2, Layers, Plus, Tag, X,
} from "lucide-react";
import { PageHeader } from "../../../components/ui/PageHeader";
import {
  useFeeTypes,
  useCreateFeeType,
  useFeeStructure,
  useGradeLevels,
} from "../../../core/api/queries";
import { useAuth } from "../../auth/auth";
import { effectiveTenantId } from "../../../core/tenant/tenantContext";
import { toItems } from "../../../core/utils/dataHelpers";
import { usePermissions } from "../../../core/rbac/usePermissions";

// ── constants ─────────────────────────────────────────────────────────────────
const FREQ_OPTIONS = [
  { value: "Monthly",  label: "Monthly"   },
  { value: "Term",     label: "Per term"  },
  { value: "Annual",   label: "Annual"    },
  { value: "OneTime",  label: "One-time"  },
];

const pkr = (v: number) =>
  new Intl.NumberFormat("en-PK", {
    style: "currency", currency: "PKR", maximumFractionDigits: 0,
  }).format(Number(v || 0));

// ── component ─────────────────────────────────────────────────────────────────
export function AccountantFeeConfigPage() {
  const { user } = useAuth();
  const permissions = usePermissions();
  const tid = effectiveTenantId(user) ?? "";

  const canManageFees = permissions.can("finance.fees.manage");

  // data
  const { data: feeTypesData,      isLoading: ftLoading  } = useFeeTypes();
  const { data: feeStructureData,  isLoading: fsLoading  } = useFeeStructure();
  const { data: gradesData }                                = useGradeLevels();

  const createFeeType = useCreateFeeType();

  const feeTypes      = Array.isArray(feeTypesData)
    ? feeTypesData
    : (feeTypesData as any)?.items ?? [];
  const feeStructure  = Array.isArray(feeStructureData)
    ? feeStructureData
    : (feeStructureData as any)?.items ?? [];
  const grades        = toItems(gradesData);

  // tabs
  const [tab, setTab] = useState<"types" | "structure">("types");

  // modal state
  const [modal, setModal]   = useState(false);
  const [form,  setForm]    = useState({ name: "", frequency: "Monthly", description: "" });
  const [error, setError]   = useState("");

  // ── handlers ────────────────────────────────────────────────────────────────
  function openModal() {
    setForm({ name: "", frequency: "Monthly", description: "" });
    setError("");
    setModal(true);
  }

  async function saveFeeType() {
    if (!form.name.trim()) { setError("Fee type name is required."); return; }
    try {
      await createFeeType.mutateAsync({
        tenantId:    tid,
        name:        form.name.trim(),
        frequency:   form.frequency,
        description: form.description.trim() || undefined,
      });
      setModal(false);
    } catch (e: any) {
      setError(e?.message ?? "Failed to create fee type. Please try again.");
    }
  }

  // ── access guard ─────────────────────────────────────────────────────────
  if (!canManageFees) {
    return (
      <>
        <PageHeader
          title="Fee Configuration"
          subtitle="Manage fee types and structures"
        />
        <div className="surface">
          <div className="empty-state">
            <BadgeDollarSign size={34} />
            <b>Access restricted</b>
            <p>Your role does not have permission to manage fee configuration.</p>
          </div>
        </div>
      </>
    );
  }

  // ── active count for tab badges ──────────────────────────────────────────
  const activeTypes = feeTypes.filter((ft: any) => ft.isActive !== false);

  return (
    <>
      <PageHeader
        title="Fee Configuration"
        subtitle="Define fee types and view per-grade fee structures"
        action={
          tab === "types" ? (
            <button className="primary" onClick={openModal}>
              <Plus size={14} /> New fee type
            </button>
          ) : undefined
        }
      />

      {/* ── Summary stat strip ─────────────────────────────────────────── */}
      <section className="metric-grid" style={{ marginBottom: 20 }}>
        <div
          className="stat-card"
          style={{
            background: "#EFF6FF", border: "1px solid #DBEAFE",
            borderRadius: "var(--r-lg)", padding: "16px 20px",
            display: "flex", alignItems: "center", gap: 14,
          }}
        >
          <span style={{
            width: 40, height: 40, borderRadius: "var(--r-md)",
            background: "#DBEAFE", display: "flex", alignItems: "center",
            justifyContent: "center", color: "#2563EB", flexShrink: 0,
          }}>
            <Tag size={20} />
          </span>
          <div>
            <div style={{ fontSize: 22, fontWeight: 700, color: "#2563EB", lineHeight: 1.1 }}>
              {feeTypes.length}
            </div>
            <div style={{ fontSize: 12, color: "#60A5FA", marginTop: 2 }}>
              Fee types &nbsp;·&nbsp; {activeTypes.length} active
            </div>
          </div>
        </div>

        <div
          className="stat-card"
          style={{
            background: "#ECFDF5", border: "1px solid #D1FAE5",
            borderRadius: "var(--r-lg)", padding: "16px 20px",
            display: "flex", alignItems: "center", gap: 14,
          }}
        >
          <span style={{
            width: 40, height: 40, borderRadius: "var(--r-md)",
            background: "#D1FAE5", display: "flex", alignItems: "center",
            justifyContent: "center", color: "#059669", flexShrink: 0,
          }}>
            <Layers size={20} />
          </span>
          <div>
            <div style={{ fontSize: 22, fontWeight: 700, color: "#059669", lineHeight: 1.1 }}>
              {feeStructure.length}
            </div>
            <div style={{ fontSize: 12, color: "#34D399", marginTop: 2 }}>
              Fee structure entries
            </div>
          </div>
        </div>
      </section>

      {/* ── Tabs ─────────────────────────────────────────────────────────── */}
      <div className="section-tabs">
        <button
          className={tab === "types" ? "active" : ""}
          onClick={() => setTab("types")}
        >
          💰 Fee types ({feeTypes.length})
        </button>
        <button
          className={tab === "structure" ? "active" : ""}
          onClick={() => setTab("structure")}
        >
          📊 Fee structure ({feeStructure.length})
        </button>
      </div>

      {/* ── Fee Types tab ─────────────────────────────────────────────────── */}
      {tab === "types" && (
        <div className="surface">
          <div className="surface-head">
            <div>
              <h3>Fee types</h3>
              <p>Define fee categories used when generating student invoices.</p>
            </div>
            <button className="primary" onClick={openModal}>
              <FilePlus2 size={14} /> New fee type
            </button>
          </div>

          {ftLoading ? (
            <div style={{ padding: 24, color: "var(--muted)", textAlign: "center" }}>
              Loading fee types…
            </div>
          ) : feeTypes.length === 0 ? (
            <div className="empty-state">
              <Tag size={34} />
              <b>No fee types yet</b>
              <p>
                Create your first fee type — e.g. Tuition Fee, Activity Fee, Transport
                Fee.
              </p>
              <button className="primary" onClick={openModal}>
                <Plus size={14} /> Add fee type
              </button>
            </div>
          ) : (
            <div className="table-wrap sticky-head">
              <table className="premium-table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Code</th>
                    <th>Frequency</th>
                    <th>Description</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {feeTypes.map((ft: any) => (
                    <tr key={ft.id}>
                      <td>
                        <b>{ft.name}</b>
                      </td>
                      <td>
                        <code style={{ fontSize: 11 }}>{ft.code ?? "—"}</code>
                      </td>
                      <td>
                        {FREQ_OPTIONS.find(f => f.value === ft.frequency)?.label
                          ?? ft.frequency
                          ?? "—"}
                      </td>
                      <td style={{ fontSize: 12, color: "var(--muted)", maxWidth: 240 }}>
                        {ft.description ?? "—"}
                      </td>
                      <td>
                        <span
                          className={`status-pill ${
                            ft.isActive !== false ? "success" : "gray"
                          }`}
                        >
                          {ft.isActive !== false ? "Active" : "Inactive"}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ── Fee Structure tab ─────────────────────────────────────────────── */}
      {tab === "structure" && (
        <div className="surface">
          <div className="surface-head">
            <div>
              <h3>Fee structure</h3>
              <p>Per-grade fee assignments — configured by the school administrator.</p>
            </div>
          </div>

          {fsLoading ? (
            <div style={{ padding: 24, color: "var(--muted)", textAlign: "center" }}>
              Loading fee structure…
            </div>
          ) : feeStructure.length === 0 ? (
            <div className="empty-state">
              <Layers size={34} />
              <b>No fee structures defined</b>
              <p>
                Fee structures are set up by the school administrator, linking grade
                levels to fee types. Contact your Admin or Tenant to configure these.
              </p>
            </div>
          ) : (
            <div className="table-wrap sticky-head">
              <table className="premium-table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Code</th>
                    <th>Grade level</th>
                    <th>Fee type</th>
                    <th>Amount</th>
                    <th>Frequency</th>
                  </tr>
                </thead>
                <tbody>
                  {feeStructure.map((fs: any) => {
                    let meta: any = {};
                    try { meta = JSON.parse(fs.metadataJson ?? "{}"); } catch { /**/ }
                    const grade = grades.find((g: any) => g.id === (fs.gradeLevelId ?? meta.gradeLevelId));
                    const feeType = feeTypes.find((ft: any) => ft.id === (fs.feeTypeId ?? meta.feeTypeId));

                    return (
                      <tr key={fs.id}>
                        <td><b>{fs.name}</b></td>
                        <td><code style={{ fontSize: 11 }}>{fs.code ?? "—"}</code></td>
                        <td>{grade?.name ?? fs.gradeLevelName ?? "—"}</td>
                        <td>
                          {feeType?.name ?? fs.feeTypeName ?? "—"}
                        </td>
                        <td>
                          <b>{pkr(fs.amount ?? meta.amount ?? 0)}</b>
                        </td>
                        <td>
                          {FREQ_OPTIONS.find(
                            f => f.value === (fs.frequency ?? meta.frequency)
                          )?.label ?? fs.frequency ?? meta.frequency ?? "—"}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* breadcrumb hint */}
          {feeStructure.length > 0 && (
            <div
              style={{
                padding: "10px 20px", borderTop: "1px solid var(--surface-3)",
                display: "flex", alignItems: "center", gap: 6,
                fontSize: 11, color: "var(--muted)",
              }}
            >
              <ChevronRight size={12} />
              To edit fee structures, ask the school administrator to update them
              under School Setup → Fee Configuration.
            </div>
          )}
        </div>
      )}

      {/* ── Create Fee Type Modal ─────────────────────────────────────────── */}
      {modal && (
        <div
          className="modal-backdrop"
          onClick={e => e.target === e.currentTarget && setModal(false)}
        >
          <div className="modal-card" style={{ width: "min(500px, 96vw)" }}>
            <div className="modal-head">
              <div>
                <h2>New fee type</h2>
                <p>Define a fee category for student billing.</p>
              </div>
              <button className="icon-button" onClick={() => setModal(false)}>
                <X size={18} />
              </button>
            </div>

            <div className="human-form">
              <div className="human-form-grid">
                <label className="human-field field-wide">
                  <span>Fee name *</span>
                  <input
                    value={form.name}
                    onChange={e => setForm(p => ({ ...p, name: e.target.value }))}
                    placeholder="e.g. Tuition Fee, Activity Fee, Transport Fee"
                    autoFocus
                  />
                </label>

                <label className="human-field">
                  <span>Billing frequency</span>
                  <select
                    value={form.frequency}
                    onChange={e => setForm(p => ({ ...p, frequency: e.target.value }))}
                  >
                    {FREQ_OPTIONS.map(f => (
                      <option key={f.value} value={f.value}>{f.label}</option>
                    ))}
                  </select>
                </label>

                <label className="human-field field-wide">
                  <span>Description</span>
                  <input
                    value={form.description}
                    onChange={e => setForm(p => ({ ...p, description: e.target.value }))}
                    placeholder="Optional — e.g. Monthly tuition charged per student"
                  />
                </label>
              </div>

              {error && (
                <div
                  style={{
                    color: "var(--danger)", fontSize: 12,
                    padding: "8px 0 0", display: "flex", alignItems: "center", gap: 6,
                  }}
                >
                  {error}
                </div>
              )}
            </div>

            <div
              className="modal-actions"
              style={{ padding: "12px 20px", borderTop: "1px solid var(--line)" }}
            >
              <button className="secondary" onClick={() => setModal(false)}>
                Cancel
              </button>
              <button
                className="primary"
                onClick={saveFeeType}
                disabled={createFeeType.isPending || !form.name.trim()}
              >
                {createFeeType.isPending ? "Creating…" : "Create fee type"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
