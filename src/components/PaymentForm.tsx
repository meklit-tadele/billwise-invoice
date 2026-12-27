import { useState } from 'react';
import type { Payment } from '../App';

interface PaymentFormProps {
  balance: number;
  onSave: (payment: Payment) => void;
  onCancel: () => void;
}

function PaymentForm({ balance, onSave, onCancel }: PaymentFormProps) {
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [method, setMethod] = useState('Cash');

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    const paymentAmount = Number(amount);

    if (paymentAmount <= 0 || paymentAmount > balance) {
      alert(`Enter an amount greater than zero and no more than ETB ${balance.toFixed(2)}.`);
      return;
    }

    onSave({
      id: `PAY-${Date.now()}`,
      amount: paymentAmount,
      date,
      method,
    });
  };

  return (
    <main className="main-content">
      <header className="topbar">
        <h1>Record Payment</h1>
      </header>

      <section className="welcome">
        <h2>Payment Details</h2>
        <p>Remaining balance: ETB {balance.toFixed(2)}</p>

        <form onSubmit={handleSubmit}>
          <label>Payment Amount (ETB)</label>
          <input
            type="number"
            min="0.01"
            max={balance}
            step="0.01"
            required
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="Enter payment amount"
          />

          <label>Payment Date</label>
          <input
            type="date"
            required
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />

          <label>Payment Method</label>
          <select
            value={method}
            onChange={(e) => setMethod(e.target.value)}
          >
            <option value="Cash">Cash</option>
            <option value="Bank Transfer">Bank Transfer</option>
            <option value="Mobile Money">Mobile Money</option>
            <option value="Other">Other</option>
          </select>

          <button type="submit">Save Payment</button>
          <button type="button" onClick={onCancel}>
            Cancel
          </button>
        </form>
      </section>
    </main>
  );
}

export default PaymentForm;