import React, { useState, useEffect } from 'react';
import { X, AlertCircle } from 'lucide-react';
import { Contact } from '../../types/crm';
import { useCrm } from '../../context/CrmContext';
import { validateEmail } from '../../utils/formatters';

interface ContactModalProps {
  open: boolean;
  editingContact?: Contact | null;
  defaultAccountId?: string;
  onClose: () => void;
}

interface ContactErrors {
  accountId?: string;
  firstName?: string;
  lastName?: string;
  email?: string;
}

export const ContactModal: React.FC<ContactModalProps> = ({
  open,
  editingContact,
  defaultAccountId,
  onClose,
}) => {
  const { data, createContact, updateContact } = useCrm();

  const [accountId, setAccountId] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [title, setTitle] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [department, setDepartment] = useState('');
  const [errors, setErrors] = useState<ContactErrors>({});

  useEffect(() => {
    if (open) {
      if (editingContact) {
        setAccountId(editingContact.accountId);
        setFirstName(editingContact.firstName);
        setLastName(editingContact.lastName);
        setTitle(editingContact.title);
        setEmail(editingContact.email);
        setPhone(editingContact.phone);
        setDepartment(editingContact.department);
      } else {
        setAccountId(defaultAccountId || data.accounts[0]?.id || '');
        setFirstName('');
        setLastName('');
        setTitle('');
        setEmail('');
        setPhone('+91 ');
        setDepartment('');
      }
      setErrors({});
    }
  }, [open, editingContact, defaultAccountId, data.accounts]);

  if (!open) return null;

  const validate = (): boolean => {
    const next: ContactErrors = {};
    if (!accountId) next.accountId = 'Select an Account to link this Contact.';
    if (!firstName.trim()) next.firstName = 'First name is required.';
    if (!lastName.trim()) next.lastName = 'Last name is required.';
    if (!email.trim()) {
      next.email = 'Email address is required.';
    } else if (!validateEmail(email)) {
      next.email = 'Enter a valid email address.';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    const payload = {
      accountId,
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      title: title.trim() || 'Manager',
      email: email.trim(),
      phone: phone.trim() || '+91 98200 00000',
      department: department.trim() || 'Operations',
    };

    if (editingContact) {
      updateContact(editingContact.id, payload);
    } else {
      createContact(payload);
    }
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="contact-modal-title"
    >
      <div className="bg-white border border-[#DDDBDA] rounded-md shadow-2xl w-full max-w-xl overflow-hidden my-auto">
        <div className="flex items-center justify-between px-6 py-4 bg-[#032D60] text-white">
          <h2 id="contact-modal-title" className="text-base font-bold">
            {editingContact ? 'Edit Contact' : 'New Contact'}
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
                <span>Please correct the highlighted required fields before saving.</span>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-[#3E3E3C] mb-1">
                Linked Account <span className="text-[#BA0517]">*</span>
              </label>
              <select
                value={accountId}
                onChange={(e) => {
                  setAccountId(e.target.value);
                  if (errors.accountId) setErrors((p) => ({ ...p, accountId: undefined }));
                }}
                className={`w-full h-9 px-2.5 text-sm rounded border bg-white ${
                  errors.accountId ? 'border-[#BA0517]' : 'border-[#C9C7C5]'
                } focus:border-[#0176D3] focus:outline-none`}
              >
                <option value="">Select Account...</option>
                {data.accounts.map((acc) => (
                  <option key={acc.id} value={acc.id}>
                    {acc.name} ({acc.city})
                  </option>
                ))}
              </select>
              {errors.accountId && (
                <p className="mt-1 text-xs font-medium text-[#BA0517]">{errors.accountId}</p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#3E3E3C] mb-1">
                  First Name <span className="text-[#BA0517]">*</span>
                </label>
                <input
                  type="text"
                  value={firstName}
                  onChange={(e) => {
                    setFirstName(e.target.value);
                    if (errors.firstName) setErrors((p) => ({ ...p, firstName: undefined }));
                  }}
                  placeholder="e.g., Deepika"
                  className={`w-full h-9 px-3 text-sm rounded border ${
                    errors.firstName ? 'border-[#BA0517]' : 'border-[#C9C7C5]'
                  } focus:border-[#0176D3] focus:outline-none`}
                />
                {errors.firstName && (
                  <p className="mt-1 text-xs font-medium text-[#BA0517]">{errors.firstName}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#3E3E3C] mb-1">
                  Last Name <span className="text-[#BA0517]">*</span>
                </label>
                <input
                  type="text"
                  value={lastName}
                  onChange={(e) => {
                    setLastName(e.target.value);
                    if (errors.lastName) setErrors((p) => ({ ...p, lastName: undefined }));
                  }}
                  placeholder="e.g., Menon"
                  className={`w-full h-9 px-3 text-sm rounded border ${
                    errors.lastName ? 'border-[#BA0517]' : 'border-[#C9C7C5]'
                  } focus:border-[#0176D3] focus:outline-none`}
                />
                {errors.lastName && (
                  <p className="mt-1 text-xs font-medium text-[#BA0517]">{errors.lastName}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#3E3E3C] mb-1">Job Title</label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Head of Procurement"
                  className="w-full h-9 px-3 text-sm rounded border border-[#C9C7C5] focus:border-[#0176D3] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#3E3E3C] mb-1">Department</label>
                <input
                  type="text"
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  placeholder="e.g., Procurement"
                  className="w-full h-9 px-3 text-sm rounded border border-[#C9C7C5] focus:border-[#0176D3] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#3E3E3C] mb-1">
                  Email <span className="text-[#BA0517]">*</span>
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (errors.email) setErrors((p) => ({ ...p, email: undefined }));
                  }}
                  placeholder="name@company.example"
                  className={`w-full h-9 px-3 text-sm rounded border ${
                    errors.email ? 'border-[#BA0517]' : 'border-[#C9C7C5]'
                  } focus:border-[#0176D3] focus:outline-none`}
                />
                {errors.email && <p className="mt-1 text-xs font-medium text-[#BA0517]">{errors.email}</p>}
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#3E3E3C] mb-1">Phone</label>
                <input
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98200 00000"
                  className="w-full h-9 px-3 text-sm rounded border border-[#C9C7C5] focus:border-[#0176D3] focus:outline-none"
                />
              </div>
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
              {editingContact ? 'Save Contact' : 'Create Contact'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
