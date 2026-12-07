import React, { useState, useEffect } from 'react';
import { X, AlertCircle } from 'lucide-react';
import {
  ACTIVITY_PRIORITIES,
  ACTIVITY_STATUSES,
  ACTIVITY_TYPES,
  Activity,
  ActivityPriority,
  ActivityStatus,
  ActivityType,
  SALES_REPS,
  SalesRep,
} from '../../types/crm';
import { useCrm } from '../../context/CrmContext';
import { getTodayIso } from '../../utils/formatters';

interface ActivityModalProps {
  open: boolean;
  editingActivity?: Activity | null;
  defaultRelatedType?: 'lead' | 'opportunity';
  defaultRelatedId?: string;
  onClose: () => void;
}

interface ActivityErrors {
  subject?: string;
  relatedId?: string;
  dueDate?: string;
}

export const ActivityModal: React.FC<ActivityModalProps> = ({
  open,
  editingActivity,
  defaultRelatedType,
  defaultRelatedId,
  onClose,
}) => {
  const { data, createActivity, updateActivity } = useCrm();

  const [subject, setSubject] = useState('');
  const [type, setType] = useState<ActivityType>('Call');
  const [relatedType, setRelatedType] = useState<'lead' | 'opportunity'>('opportunity');
  const [relatedId, setRelatedId] = useState('');
  const [owner, setOwner] = useState<SalesRep>('Aarav Mehta');
  const [dueDate, setDueDate] = useState(getTodayIso());
  const [priority, setPriority] = useState<ActivityPriority>('Medium');
  const [status, setStatus] = useState<ActivityStatus>('Open');
  const [notes, setNotes] = useState('');
  const [errors, setErrors] = useState<ActivityErrors>({});

  useEffect(() => {
    if (open) {
      if (editingActivity) {
        setSubject(editingActivity.subject);
        setType(editingActivity.type);
        setRelatedType(editingActivity.relatedType);
        setRelatedId(editingActivity.relatedId);
        setOwner(editingActivity.owner);
        setDueDate(editingActivity.dueDate);
        setPriority(editingActivity.priority);
        setStatus(editingActivity.status);
        setNotes(editingActivity.notes);
      } else {
        const initType = defaultRelatedType ?? 'opportunity';
        setSubject('');
        setType('Call');
        setRelatedType(initType);
        if (defaultRelatedId) {
          setRelatedId(defaultRelatedId);
        } else if (initType === 'opportunity') {
          setRelatedId(data.opportunities[0]?.id || '');
        } else {
          setRelatedId(data.leads[0]?.id || '');
        }
        setOwner('Aarav Mehta');
        setDueDate(getTodayIso());
        setPriority('Medium');
        setStatus('Open');
        setNotes('');
      }
      setErrors({});
    }
  }, [open, editingActivity, defaultRelatedType, defaultRelatedId, data.opportunities, data.leads]);

  if (!open) return null;

  const handleRelatedTypeChange = (nextType: 'lead' | 'opportunity') => {
    setRelatedType(nextType);
    if (nextType === 'lead') {
      setRelatedId(data.leads[0]?.id || '');
    } else {
      setRelatedId(data.opportunities[0]?.id || '');
    }
    if (errors.relatedId) setErrors((p) => ({ ...p, relatedId: undefined }));
  };

  const validate = (): boolean => {
    const next: ActivityErrors = {};
    if (!subject.trim()) next.subject = 'Activity subject is required.';
    if (!relatedId) next.relatedId = 'Select a related Lead or Opportunity.';
    if (!dueDate) next.dueDate = 'Due date is required.';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    const payload = {
      subject: subject.trim(),
      type,
      relatedType,
      relatedId,
      owner,
      dueDate,
      priority,
      status,
      notes: notes.trim(),
    };

    if (editingActivity) {
      updateActivity(editingActivity.id, payload);
    } else {
      createActivity(payload);
    }
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="activity-modal-title"
    >
      <div className="bg-white border border-[#DDDBDA] rounded-md shadow-2xl w-full max-w-xl overflow-hidden my-auto">
        <div className="flex items-center justify-between px-6 py-4 bg-[#032D60] text-white">
          <h2 id="activity-modal-title" className="text-base font-bold">
            {editingActivity ? 'Edit Activity / Task' : 'Log Activity / Task'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-white/80 hover:text-white rounded"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate>
          <div className="p-6 space-y-4">
            {Object.keys(errors).length > 0 && (
              <div className="flex items-start gap-2.5 p-3 bg-[#FEF1EE] border border-[#BA0517]/40 rounded text-xs text-[#BA0517]">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>Please complete the required fields below.</span>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-[#3E3E3C] mb-1">
                Subject <span className="text-[#BA0517]">*</span>
              </label>
              <input
                type="text"
                value={subject}
                onChange={(e) => {
                  setSubject(e.target.value);
                  if (errors.subject) setErrors((p) => ({ ...p, subject: undefined }));
                }}
                placeholder="e.g., Executive pricing review call with CFO"
                className={`w-full h-9 px-3 text-sm rounded border ${
                  errors.subject ? 'border-[#BA0517]' : 'border-[#C9C7C5]'
                } focus:border-[#0176D3] focus:outline-none`}
              />
              {errors.subject && (
                <p className="mt-1 text-xs font-medium text-[#BA0517]">{errors.subject}</p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#3E3E3C] mb-1">Activity Type</label>
                <select
                  value={type}
                  onChange={(e) => setType(e.target.value as ActivityType)}
                  className="w-full h-9 px-2.5 text-sm rounded border border-[#C9C7C5] bg-white focus:border-[#0176D3] focus:outline-none"
                >
                  {ACTIVITY_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#3E3E3C] mb-1">
                  Due Date <span className="text-[#BA0517]">*</span>
                </label>
                <input
                  type="date"
                  value={dueDate}
                  onChange={(e) => {
                    setDueDate(e.target.value);
                    if (errors.dueDate) setErrors((p) => ({ ...p, dueDate: undefined }));
                  }}
                  className={`w-full h-9 px-3 text-sm rounded border ${
                    errors.dueDate ? 'border-[#BA0517]' : 'border-[#C9C7C5]'
                  } focus:border-[#0176D3] focus:outline-none`}
                />
                {errors.dueDate && (
                  <p className="mt-1 text-xs font-medium text-[#BA0517]">{errors.dueDate}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#3E3E3C] mb-1">Related To Type</label>
                <div className="grid grid-cols-2 gap-1 p-1 bg-[#F3F3F3] border border-[#DDDBDA] rounded">
                  <button
                    type="button"
                    onClick={() => handleRelatedTypeChange('opportunity')}
                    className={`py-1 text-xs font-semibold rounded transition-colors ${
                      relatedType === 'opportunity'
                        ? 'bg-white text-[#0176D3] shadow-xs'
                        : 'text-[#5C5C5C] hover:text-[#181818]'
                    }`}
                  >
                    Opportunity
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRelatedTypeChange('lead')}
                    className={`py-1 text-xs font-semibold rounded transition-colors ${
                      relatedType === 'lead'
                        ? 'bg-white text-[#0176D3] shadow-xs'
                        : 'text-[#5C5C5C] hover:text-[#181818]'
                    }`}
                  >
                    Lead
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#3E3E3C] mb-1">
                  Related {relatedType === 'lead' ? 'Lead' : 'Opportunity'}{' '}
                  <span className="text-[#BA0517]">*</span>
                </label>
                <select
                  value={relatedId}
                  onChange={(e) => {
                    setRelatedId(e.target.value);
                    if (errors.relatedId) setErrors((p) => ({ ...p, relatedId: undefined }));
                  }}
                  className={`w-full h-9 px-2.5 text-sm rounded border bg-white ${
                    errors.relatedId ? 'border-[#BA0517]' : 'border-[#C9C7C5]'
                  } focus:border-[#0176D3] focus:outline-none`}
                >
                  <option value="">Select Record...</option>
                  {relatedType === 'opportunity'
                    ? data.opportunities.map((o) => (
                        <option key={o.id} value={o.id}>
                          {o.name}
                        </option>
                      ))
                    : data.leads.map((l) => (
                        <option key={l.id} value={l.id}>
                          {l.firstName} {l.lastName} ({l.company})
                        </option>
                      ))}
                </select>
                {errors.relatedId && (
                  <p className="mt-1 text-xs font-medium text-[#BA0517]">{errors.relatedId}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#3E3E3C] mb-1">Assigned Rep</label>
                <select
                  value={owner}
                  onChange={(e) => setOwner(e.target.value as SalesRep)}
                  className="w-full h-9 px-2.5 text-sm rounded border border-[#C9C7C5] bg-white focus:border-[#0176D3] focus:outline-none"
                >
                  {SALES_REPS.map((rep) => (
                    <option key={rep} value={rep}>
                      {rep}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-semibold text-[#3E3E3C] mb-1">Priority</label>
                  <select
                    value={priority}
                    onChange={(e) => setPriority(e.target.value as ActivityPriority)}
                    className="w-full h-9 px-2 text-sm rounded border border-[#C9C7C5] bg-white focus:border-[#0176D3] focus:outline-none"
                  >
                    {ACTIVITY_PRIORITIES.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#3E3E3C] mb-1">Status</label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as ActivityStatus)}
                    className="w-full h-9 px-2 text-sm rounded border border-[#C9C7C5] bg-white focus:border-[#0176D3] focus:outline-none"
                  >
                    {ACTIVITY_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#3E3E3C] mb-1">Notes</label>
              <textarea
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Call outcome, agenda items, or follow-up details..."
                className="w-full p-3 text-sm rounded border border-[#C9C7C5] focus:border-[#0176D3] focus:outline-none"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 px-6 py-3.5 bg-[#F9F9FA] border-t border-[#DDDBDA]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-[#3E3E3C] bg-white border border-[#C9C7C5] rounded hover:bg-[#F3F3F3] transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-xs font-semibold text-white bg-[#0176D3] hover:bg-[#014486] rounded transition-colors"
            >
              {editingActivity ? 'Save Activity' : 'Log Activity'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
