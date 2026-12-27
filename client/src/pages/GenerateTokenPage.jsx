import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Ticket, User, Phone, Calendar, Building2, Info } from 'lucide-react';
import { DEFAULT_DEPARTMENTS, GENDER_OPTIONS } from '../constants/hospital';
import { api } from '../services/api';
import AlertMessage from '../components/AlertMessage';

export default function GenerateTokenPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialDepartment = searchParams.get('department') || '';

  const [departments, setDepartments] = useState(DEFAULT_DEPARTMENTS);
  const [formData, setFormData] = useState({
    patientName: '',
    mobileNumber: '',
    age: '',
    gender: '',
    department: initialDepartment,
    visitType: 'Walk-in',
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    api
      .getDepartments()
      .then((res) => {
        if (active && Array.isArray(res.data) && res.data.length > 0) {
          setDepartments(res.data);
          if (
            initialDepartment &&
            !res.data.some((dept) => dept.name === initialDepartment)
          ) {
            setFormData((prev) => ({ ...prev, department: '' }));
          }
        }
      })
      .catch(() => {
        // Fallback departments remain active
      });
    return () => {
      active = false;
    };
  }, [initialDepartment]);

  const validateClient = () => {
    const errors = {};
    const name = formData.patientName.trim();
    const mobileClean = formData.mobileNumber.replace(/[\s\-()]/g, '');
    const mobileDigits = mobileClean.replace(/^\+/, '');
    const ageNum = Number(formData.age);

    if (!name) {
      errors.patientName = 'Patient full name is required.';
    } else if (name.length < 2) {
      errors.patientName = 'Full name must be at least 2 characters.';
    }

    if (!formData.mobileNumber.trim()) {
      errors.mobileNumber = 'Mobile number is required.';
    } else if (!/^\+?\d{10,15}$/.test(mobileClean) || !/^\d{10,15}$/.test(mobileDigits)) {
      errors.mobileNumber = 'Enter a valid mobile number (10 to 15 digits).';
    }

    if (formData.age === '') {
      errors.age = 'Age is required.';
    } else if (!Number.isInteger(ageNum) || ageNum < 1 || ageNum > 120) {
      errors.age = 'Age must be a whole number between 1 and 120.';
    }

    if (!formData.department) {
      errors.department = 'Please select a department.';
    }

    return errors;
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (fieldErrors[name]) {
      setFieldErrors((prev) => ({ ...prev, [name]: '' }));
    }
    if (serverError) {
      setServerError('');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError('');

    const errors = validateClient();
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setSubmitting(true);
    try {
      const response = await api.createToken({
        patientName: formData.patientName.trim(),
        mobileNumber: formData.mobileNumber.trim(),
        age: Number(formData.age),
        gender: formData.gender,
        department: formData.department,
        visitType: 'Walk-in',
      });

      const tokenData = response.data;
      try {
        sessionStorage.setItem('mediqueue_last_token', JSON.stringify(tokenData));
      } catch (_err) {
        // Non-fatal if sessionStorage is disabled
      }

      navigate('/confirmation', { state: { token: tokenData } });
    } catch (err) {
      if (err.errors && Object.keys(err.errors).length > 0) {
        setFieldErrors(err.errors);
      }
      setServerError(err.message || 'Unable to generate your token. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="container page-container">
      <div className="form-page-header">
        <span className="page-eyebrow">Walk-in Registration</span>
        <h1>Generate Consultation Token</h1>
        <p>
          Fill in your basic visit details to receive a unique queue token for today.
        </p>
      </div>

      <div className="form-layout">
        <form className="card form-card" onSubmit={handleSubmit} noValidate>
          <AlertMessage
            type="error"
            message={serverError}
            onClose={() => setServerError('')}
          />

          <div className="form-group">
            <label htmlFor="patientName">
              <User size={15} /> Patient Full Name <span className="required">*</span>
            </label>
            <input
              id="patientName"
              name="patientName"
              type="text"
              autoComplete="name"
              placeholder="e.g., Sample Patient Name"
              value={formData.patientName}
              onChange={handleChange}
              className={fieldErrors.patientName ? 'input-error' : ''}
              aria-invalid={Boolean(fieldErrors.patientName)}
              aria-describedby={fieldErrors.patientName ? 'patientName-error' : undefined}
              maxLength={100}
              required
            />
            {fieldErrors.patientName && (
              <p id="patientName-error" className="field-error">
                {fieldErrors.patientName}
              </p>
            )}
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="mobileNumber">
                <Phone size={15} /> Mobile Number <span className="required">*</span>
              </label>
              <input
                id="mobileNumber"
                name="mobileNumber"
                type="tel"
                autoComplete="tel"
                placeholder="e.g., 9000000001"
                value={formData.mobileNumber}
                onChange={handleChange}
                className={fieldErrors.mobileNumber ? 'input-error' : ''}
                aria-invalid={Boolean(fieldErrors.mobileNumber)}
                aria-describedby={fieldErrors.mobileNumber ? 'mobileNumber-error' : undefined}
                required
              />
              {fieldErrors.mobileNumber && (
                <p id="mobileNumber-error" className="field-error">
                  {fieldErrors.mobileNumber}
                </p>
              )}
            </div>

            <div className="form-group">
              <label htmlFor="age">
                <Calendar size={15} /> Age (Years) <span className="required">*</span>
              </label>
              <input
                id="age"
                name="age"
                type="number"
                min="1"
                max="120"
                step="1"
                placeholder="e.g., 32"
                value={formData.age}
                onChange={handleChange}
                className={fieldErrors.age ? 'input-error' : ''}
                aria-invalid={Boolean(fieldErrors.age)}
                aria-describedby={fieldErrors.age ? 'age-error' : undefined}
                required
              />
              {fieldErrors.age && (
                <p id="age-error" className="field-error">
                  {fieldErrors.age}
                </p>
              )}
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="department">
                <Building2 size={15} /> Department <span className="required">*</span>
              </label>
              <select
                id="department"
                name="department"
                value={formData.department}
                onChange={handleChange}
                className={fieldErrors.department ? 'input-error' : ''}
                aria-invalid={Boolean(fieldErrors.department)}
                aria-describedby={fieldErrors.department ? 'department-error' : undefined}
                required
              >
                <option value="">Select a department</option>
                {departments.map((dept) => (
                  <option key={dept.name} value={dept.name}>
                    {dept.name} ({dept.prefix})
                  </option>
                ))}
              </select>
              {fieldErrors.department && (
                <p id="department-error" className="field-error">
                  {fieldErrors.department}
                </p>
              )}
            </div>

            <div className="form-group">
              <label htmlFor="gender">Gender (Optional)</label>
              <select
                id="gender"
                name="gender"
                value={formData.gender}
                onChange={handleChange}
              >
                <option value="">Select gender</option>
                {GENDER_OPTIONS.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="visitType">Visit Type</label>
            <div className="visit-type-pill" id="visitType">
              <span className="status-dot dot-teal" aria-hidden="true" />
              Walk-in Consultation
            </div>
          </div>

          <button
            type="submit"
            className="btn btn-primary btn-lg btn-block"
            disabled={submitting}
          >
            <Ticket size={18} />
            {submitting ? 'Generating token...' : 'Generate My Token'}
          </button>
        </form>

        <aside className="info-sidebar">
          <div className="card info-card">
            <div className="info-card-title">
              <Info size={18} />
              <h3>What happens next?</h3>
            </div>
            <ul className="info-list">
              <li>A unique token number is reserved immediately for your department and date.</li>
              <li>Present your token number at the reception or wait for it on the queue screen.</li>
              <li>Your mobile number is never displayed on the public queue board.</li>
            </ul>
          </div>

          <div className="card info-card info-card-notice">
            <h3>Demo Privacy Notice</h3>
            <p>
              This application is for demonstration purposes. Do not enter real medical history,
              diagnosis details, or government ID numbers.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
