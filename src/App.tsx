
import { useEffect, useState } from 'react';
import InvoiceForm from './components/InvoiceForm';
import PaymentForm from './components/PaymentForm';
import CustomerManager from './components/CustomerManager';
import './App.css';

export interface InvoiceItem {
  description: string;
  quantity: number;
  price: number;
}

export interface Payment {
  id: string;
  amount: number;
  date: string;
  method: string;
}

export interface Customer {
  id: string;
  name: string;
  phone: string;
  email: string;
  address: string;
}

export interface Invoice {
  id: string;
  customer: string;
  date: string;
  dueDate: string;
  items: InvoiceItem[];
  payments: Payment[];
  amount: number;
  status: string;
}

function App() {
  const [showInvoiceForm, setShowInvoiceForm] = useState(false);
  const [showCustomerManager, setShowCustomerManager] = useState(false);
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);
  const [invoiceToEdit, setInvoiceToEdit] = useState<Invoice | null>(null);
  const [showPaymentForm, setShowPaymentForm] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  const [customers, setCustomers] = useState<Customer[]>(() => {
    const saved = localStorage.getItem('billwise-customers');
    return saved ? JSON.parse(saved) as Customer[] : [];
  });

  const [invoices, setInvoices] = useState<Invoice[]>(() => {
    const saved = localStorage.getItem('billwise-invoices');
    return saved ? JSON.parse(saved) as Invoice[] : [];
  });

  // Handle browser and Android back navigation while the invoice form is open.
  useEffect(() => {
    const handlePopState = () => {
      if (showInvoiceForm) {
        setShowInvoiceForm(false);
        setInvoiceToEdit(null);
      }
    };

    window.addEventListener('popstate', handlePopState);

    return () => {
      window.removeEventListener('popstate', handlePopState);
    };
  }, [showInvoiceForm]);

  const openInvoiceForm = (invoice?: Invoice) => {
    setInvoiceToEdit(invoice || null);

    window.history.pushState(
      { billwise: 'invoice-form' },
      '',
      '#create-invoice'
    );

    setShowInvoiceForm(true);
  };

  const closeInvoiceForm = () => {
    if (window.history.state?.billwise === 'invoice-form') {
      window.history.back();
    } else {
      setShowInvoiceForm(false);
      setInvoiceToEdit(null);
    }
  };

  const handleSaveInvoice = (invoice: Invoice) => {
    const updatedInvoices = invoiceToEdit
      ? invoices.map((item) =>
          item.id === invoice.id ? invoice : item
        )
      : [...invoices, invoice];

    setInvoices(updatedInvoices);
    localStorage.setItem(
      'billwise-invoices',
      JSON.stringify(updatedInvoices)
    );

    if (invoiceToEdit) {
      setSelectedInvoice(invoice);
    }

    closeInvoiceForm();
  };

  const handleSaveCustomer = (customer: Customer) => {
    const existingCustomer = customers.some(
      (item) => item.id === customer.id
    );

    const updatedCustomers = existingCustomer
      ? customers.map((item) =>
          item.id === customer.id ? customer : item
        )
      : [...customers, customer];

    setCustomers(updatedCustomers);
    localStorage.setItem(
      'billwise-customers',
      JSON.stringify(updatedCustomers)
    );
  };

  const handleRecordPayment = (payment: Payment) => {
    if (!selectedInvoice) return;

    const updatedPayments = [
      ...(selectedInvoice.payments || []),
      payment,
    ];

    const totalPaid = updatedPayments.reduce(
      (sum, item) => sum + item.amount,
      0
    );

    const updatedInvoice = {
      ...selectedInvoice,
      payments: updatedPayments,
      status:
        totalPaid >= selectedInvoice.amount
          ? 'Paid'
          : selectedInvoice.dueDate &&
              new Date(selectedInvoice.dueDate) <
                new Date(new Date().toDateString())
            ? 'Overdue'
            : totalPaid > 0
              ? 'Partially Paid'
              : 'Unpaid',
    };

    const updatedInvoices = invoices.map((invoice) =>
      invoice.id === updatedInvoice.id ? updatedInvoice : invoice
    );

    setInvoices(updatedInvoices);
    setSelectedInvoice(updatedInvoice);

    localStorage.setItem(
      'billwise-invoices',
      JSON.stringify(updatedInvoices)
    );
  };

  const handleDeleteCustomer = (id: string) => {
    const updatedCustomers = customers.filter(
      (customer) => customer.id !== id
    );

    setCustomers(updatedCustomers);
    localStorage.setItem(
      'billwise-customers',
      JSON.stringify(updatedCustomers)
    );
  };

  const totalInvoiced = invoices.reduce(
    (sum, invoice) => sum + invoice.amount,
    0
  );

  const totalPaymentsReceived = invoices.reduce(
    (sum, invoice) =>
      sum +
      (invoice.payments || []).reduce(
        (paymentSum, payment) => paymentSum + payment.amount,
        0
      ),
    0
  );

  const totalOutstanding = totalInvoiced - totalPaymentsReceived;

  const getInvoiceStatus = (invoice: Invoice) => {
    const totalPaid = (invoice.payments || []).reduce(
      (sum, payment) => sum + payment.amount,
      0
    );

    if (totalPaid >= invoice.amount) return 'Paid';

    if (
      invoice.dueDate &&
      new Date(invoice.dueDate) < new Date(new Date().toDateString())
    ) {
      return 'Overdue';
    }

    return totalPaid > 0 ? 'Partially Paid' : 'Unpaid';
  };

  const totalOverdue = invoices.filter(
    (invoice) => getInvoiceStatus(invoice) === 'Overdue'
  ).length;

  const filteredInvoices = invoices.filter((invoice) => {
    const matchesSearch =
      invoice.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
      invoice.customer.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesStatus =
      statusFilter === 'All' ||
      getInvoiceStatus(invoice) === statusFilter;

    return matchesSearch && matchesStatus;
  });

  if (showCustomerManager) {
    return (
      <CustomerManager
        customers={customers}
        onSave={handleSaveCustomer}
        onDelete={handleDeleteCustomer}
        onBack={() => setShowCustomerManager(false)}
      />
    );
  }

  if (showPaymentForm && selectedInvoice) {
    const balance =
      selectedInvoice.amount -
      (selectedInvoice.payments || []).reduce(
        (sum, payment) => sum + payment.amount,
        0
      );

    return (
      <PaymentForm
        balance={balance}
        onSave={(payment) => {
          handleRecordPayment(payment);
          setShowPaymentForm(false);
        }}
        onCancel={() => setShowPaymentForm(false)}
      />
    );
  }

  if (selectedInvoice) {
    const selectedInvoicePaid = (selectedInvoice.payments || []).reduce(
      (sum, payment) => sum + payment.amount,
      0
    );

    const selectedInvoiceBalance =
      selectedInvoice.amount - selectedInvoicePaid;

    return (
      <main className="main-content">
        <header className="topbar">
          <h1>Invoice Details</h1>
          <button onClick={() => setSelectedInvoice(null)}>
            Back to Dashboard
          </button>
        </header>

        <section className="welcome">
          <h2>{selectedInvoice.id}</h2>
          <p>Customer: {selectedInvoice.customer}</p>
          <p>Invoice Date: {selectedInvoice.date}</p>
          <p>Due Date: {selectedInvoice.dueDate || '—'}</p>
          <p>Status: {getInvoiceStatus(selectedInvoice)}</p>
          <p>Amount Paid: ETB {selectedInvoicePaid.toFixed(2)}</p>
          <p>Remaining Balance: ETB {selectedInvoiceBalance.toFixed(2)}</p>

          <h3>Products & Services</h3>

          {(selectedInvoice.items || []).map((item, index) => (
            <div key={index}>
              <p>Description: {item.description}</p>
              <p>Quantity: {item.quantity}</p>
              <p>Unit Price: ETB {item.price.toFixed(2)}</p>
              <p>
                Subtotal: ETB {(item.quantity * item.price).toFixed(2)}
              </p>
            </div>
          ))}

          <h3>Payment History</h3>

          {(selectedInvoice.payments || []).length === 0 ? (
            <p>No payments recorded yet.</p>
          ) : (
            (selectedInvoice.payments || []).map((payment) => (
              <div key={payment.id}>
                <p>Amount: ETB {payment.amount.toFixed(2)}</p>
                <p>Date: {payment.date}</p>
                <p>Method: {payment.method}</p>
              </div>
            ))
          )}

          <h2>Total: ETB {selectedInvoice.amount.toFixed(2)}</h2>

          <button
            className="delete-button"
            onClick={() => {
              openInvoiceForm(selectedInvoice);
              setSelectedInvoice(null);
            }}
          >
            Edit Invoice
          </button>

          {selectedInvoiceBalance > 0 && (
            <button onClick={() => setShowPaymentForm(true)}>
              Record Payment
            </button>
          )}

          <button
            onClick={async () => {
              const { default: generateInvoicePDF } = await import(
                './utils/generateInvoicePDF'
              );

              generateInvoicePDF(selectedInvoice);
            }}
          >
            Download Invoice PDF
          </button>

          <button
            onClick={() => {
              const confirmed = window.confirm(
                'Are you sure you want to delete this invoice? This action cannot be undone.'
              );

              if (confirmed) {
                const updatedInvoices = invoices.filter(
                  (invoice) => invoice.id !== selectedInvoice.id
                );

                setInvoices(updatedInvoices);
                localStorage.setItem(
                  'billwise-invoices',
                  JSON.stringify(updatedInvoices)
                );

                setSelectedInvoice(null);
              }
            }}
          >
            Delete Invoice
          </button>
        </section>
      </main>
    );
  }

  return (
    <div className="app">
      {showInvoiceForm ? (
        <InvoiceForm
          onSave={handleSaveInvoice}
          onCancel={closeInvoiceForm}
          initialInvoice={invoiceToEdit || undefined}
          customers={customers}
        />
      ) : (
        <>
          <aside className="sidebar">
            <h2>Billwise</h2>

            <nav>
              <a href="#">Dashboard</a>
              <a href="#">Invoices</a>

              <a
                href="#"
                onClick={(e) => {
                  e.preventDefault();
                  setShowCustomerManager(true);
                }}
              >
                Customers
              </a>

              <a href="#">Products & Services</a>
              <a href="#">Payments</a>
              <a href="#">Reports</a>
              <a href="#">Settings</a>
            </nav>
          </aside>

          <main className="main-content">
            <header className="topbar">
              <h1>Dashboard</h1>

              <button onClick={() => openInvoiceForm()}>
                Create Invoice
              </button>
            </header>

            <section className="welcome">
              <h2>Welcome to Billwise</h2>
              <p>Manage your invoices and payments in one place.</p>
            </section>

            <section className="summary-cards">
              <div className="summary-card">
                <p>Total Invoiced</p>
                <h2>ETB {totalInvoiced.toFixed(2)}</h2>
                <span>All invoices created</span>
              </div>

              <div className="summary-card">
                <p>Payments Received</p>
                <h2>ETB {totalPaymentsReceived.toFixed(2)}</h2>
                <span>Total collected</span>
              </div>

              <div className="summary-card">
                <p>Outstanding</p>
                <h2>ETB {totalOutstanding.toFixed(2)}</h2>
                <span>Awaiting payment</span>
              </div>

              <div className="summary-card">
                <p>Total Invoices</p>
                <h2>{invoices.length}</h2>
                <span>Invoices created</span>
              </div>

              <div className="summary-card">
                <p>Overdue Invoices</p>
                <h2>{totalOverdue}</h2>
                <span>Past their due date</span>
              </div>
            </section>

            <section className="recent-invoices">
              <div className="invoice-controls">
                <div className="invoice-search">
                  <input
                    type="text"
                    placeholder="Search by invoice ID or customer..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
                </div>

                <div className="invoice-filter">
                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                  >
                    <option value="All">All Statuses</option>
                    <option value="Unpaid">Unpaid</option>
                    <option value="Partially Paid">Partially Paid</option>
                    <option value="Overdue">Overdue</option>
                    <option value="Paid">Paid</option>
                  </select>
                </div>
              </div>

              <div className="section-header">
                <div>
                  <h2>Recent Invoices</h2>
                  <p>Keep track of your latest invoices.</p>
                </div>
              </div>

              {invoices.length === 0 ? (
                <div className="empty-state">
                  <p>No invoices yet</p>
                  <span>Your recent invoices will appear here.</span>
                </div>
              ) : (
                <div className="invoice-table">
                  <div className="table-header">
                    <span>Invoice ID</span>
                    <span>Customer</span>
                    <span>Date</span>
                    <span>Due Date</span>
                    <span>Amount</span>
                    <span>Status</span>
                  </div>

                  {filteredInvoices.map((invoice) => (
                    <div
                      className="table-header"
                      key={invoice.id}
                      onClick={() => setSelectedInvoice(invoice)}
                      style={{ cursor: 'pointer' }}
                    >
                      <span>{invoice.id}</span>
                      <span>{invoice.customer}</span>
                      <span>{invoice.date}</span>
                      <span>{invoice.dueDate || '—'}</span>
                      <span>ETB {invoice.amount.toFixed(2)}</span>
                      <span>{getInvoiceStatus(invoice)}</span>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </main>
        </>
      )}
    </div>
  );
}

export default App;
