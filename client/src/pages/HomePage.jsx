import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Ticket,
  Clock,
  ShieldCheck,
  ArrowRight,
  Stethoscope,
  Baby,
  Smile,
  HeartPulse,
  Bone,
  Ear,
  CheckCircle2,
  ClipboardList,
} from 'lucide-react';
import { DEFAULT_DEPARTMENTS } from '../constants/hospital';
import { api } from '../services/api';

const DEPT_ICONS = {
  'General Medicine': Stethoscope,
  Pediatrics: Baby,
  Dental: Smile,
  Cardiology: HeartPulse,
  Orthopedics: Bone,
  ENT: Ear,
};

export default function HomePage() {
  const [departments, setDepartments] = useState(DEFAULT_DEPARTMENTS);

  useEffect(() => {
    let active = true;
    api
      .getDepartments()
      .then((res) => {
        if (active && Array.isArray(res.data) && res.data.length > 0) {
          setDepartments(res.data);
        }
      })
      .catch(() => {
        // Keep static fallback list if API is temporarily unreachable
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="home-page">
      {/* Hero section */}
      <section className="hero">
        <div className="container hero-grid">
          <div className="hero-copy">
            <span className="hero-eyebrow">
              <CheckCircle2 size={14} />
              Walk-in Outpatient Queue System
            </span>
            <h1>Skip the crowded counter with smart hospital tokens.</h1>
            <p className="hero-subtitle">
              Register for your walk-in consultation in seconds, receive a unique department
              token, and track your live turn without exposing personal contact details.
            </p>
            <div className="hero-actions">
              <Link to="/register" className="btn btn-primary btn-lg">
                <Ticket size={19} />
                Generate Token
              </Link>
              <Link to="/queue" className="btn btn-outline btn-lg">
                <Clock size={19} />
                Check Live Queue
              </Link>
            </div>
            <div className="hero-trust">
              <span>
                <ShieldCheck size={16} />
                Privacy-safe public board
              </span>
              <span>
                <Clock size={16} />
                Atomic daily token numbering
              </span>
            </div>
          </div>

          <div className="hero-visual" aria-hidden="true">
            <div className="preview-ticket">
              <div className="preview-ticket-top">
                <span className="preview-label">Sample Walk-In Token</span>
                <span className="status-badge badge-called">
                  <span className="status-dot" />
                  Called
                </span>
              </div>
              <div className="preview-number">GM-014</div>
              <div className="preview-dept">General Medicine</div>
              <div className="preview-meta">
                <div>
                  <small>Visit Type</small>
                  <strong>Walk-in</strong>
                </div>
                <div>
                  <small>Queue Ahead</small>
                  <strong>Now Serving</strong>
                </div>
              </div>
              <div className="preview-bar">
                <span style={{ width: '78%' }} />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="section">
        <div className="container">
          <div className="section-heading">
            <h2>How MediQueue works</h2>
            <p>Three simple steps for a calmer, faster outpatient visit.</p>
          </div>
          <div className="steps-grid">
            <div className="step-card">
              <div className="step-icon">
                <ClipboardList size={22} />
              </div>
              <span className="step-num">Step 1</span>
              <h3>Register your visit</h3>
              <p>Enter basic walk-in details and pick the department you are visiting today.</p>
            </div>
            <div className="step-card">
              <div className="step-icon">
                <Ticket size={22} />
              </div>
              <span className="step-num">Step 2</span>
              <h3>Receive a unique token</h3>
              <p>
                Get an instant department-coded token such as <strong>GM-001</strong>,{' '}
                <strong>PED-001</strong>, or <strong>DEN-001</strong>.
              </p>
            </div>
            <div className="step-card">
              <div className="step-icon">
                <Clock size={22} />
              </div>
              <span className="step-num">Step 3</span>
              <h3>Track your turn live</h3>
              <p>
                Check the currently called token and waiting list on any phone without showing
                private phone numbers.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Departments */}
      <section className="section section-muted">
        <div className="container">
          <div className="section-heading">
            <h2>Available Departments</h2>
            <p>Select a department to generate a walk-in token or inspect its live queue.</p>
          </div>
          <div className="dept-grid">
            {departments.map((dept) => {
              const Icon = DEPT_ICONS[dept.name] || Stethoscope;
              return (
                <article key={dept.name} className="dept-card">
                  <div className="dept-card-header">
                    <span className="dept-icon">
                      <Icon size={20} />
                    </span>
                    <span className="dept-prefix">{dept.prefix}</span>
                  </div>
                  <h3>{dept.name}</h3>
                  <p>{dept.description}</p>
                  <div className="dept-card-actions">
                    <Link
                      to={`/register?department=${encodeURIComponent(dept.name)}`}
                      className="text-link"
                    >
                      Get token <ArrowRight size={15} />
                    </Link>
                    <Link
                      to={`/queue?department=${encodeURIComponent(dept.name)}`}
                      className="text-link text-link-muted"
                    >
                      View queue
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
