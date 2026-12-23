'use client';

import { useState } from 'react';
import emailjs from '@emailjs/browser';

export default function ContactPage() {
  const [status, setStatus] = useState('');

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setStatus('Envoi en cours...');

    const form = e.currentTarget;
    const formData = new FormData(form);
    formData.append('time', new Date().toLocaleString('fr-FR'));

    emailjs
      .sendForm('service_t8tooxd', 'template_vd5y1jo', formData, {
        publicKey: '7wKaukhuPCS7kAuP5',
      })
      .then(() => {
        setStatus('Message envoyé avec succès !');
        form.reset();
      })
      .catch((error) => {
        setStatus('Erreur : ' + error.text);
      });
  };

  return (
    <div style={{ maxWidth: '500px', margin: '50px auto', padding: '20px' }}>
      <h1>Contactez-nous</h1>
      <form onSubmit={handleSubmit}>
        <input 
          name="name" 
          placeholder="Votre nom" 
          required 
          style={{ width: '100%', padding: '10px', marginBottom: '10px' }} 
        />
        <input 
          name="email" 
          type="email" 
          placeholder="Votre email" 
          required 
          style={{ width: '100%', padding: '10px', marginBottom: '10px' }} 
        />
        <textarea 
          name="message" 
          placeholder="Votre message" 
          required 
          style={{ width: '100%', padding: '10px', marginBottom: '10px', height: '120px' }} 
        />
        <button type="submit" style={{ padding: '10px 20px' }}>
          Envoyer
        </button>
      </form>
      {status && <p style={{ marginTop: '15px' }}>{status}</p>}
    </div>
  );
}