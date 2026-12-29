
import { useEffect, useState } from 'react';
import { supabase } from './lib/supabase';
import type { Session } from '@supabase/supabase-js';
import Auth from './components/Auth';
import DataMigration from './components/DataMigration';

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

interface SupabaseInvoiceItem {
  description: string;
  quantity: number;
  unit_price: number;
}

interface SupabasePayment {
  id: string;
  amount: number;
  payment_date: string;
  method: string | null;
}

interface SupabaseInvoice {
  invoice_number: string;
  invoice_date: string;
  due_date: string;
  status: string;
  customers: { name: string } | null;
  invoice_items: SupabaseInvoiceItem[];
  payments: SupabasePayment[];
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
    const [session, setSession] = useState<Session | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [workspaceLoading, setWorkspaceLoading] = useState(false);
  const [workspaceId, setWorkspaceId] = useState<string | null>(null);
    useEffect(() => {
    supabase.auth.getSession().then(({ data, error }) => {
      if (error) {
        console.error('Could not retrieve session:', error.message);
      }

      setSession(data.session);
      setAuthLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession);
      setAuthLoading(false);
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);
  useEffect(() => {
  if (!session) return;

  const setupWorkspace = async () => {
    setWorkspaceLoading(true);

    const { data, error } = await supabase.rpc('ensure_user_workspace');

if (!error) {
  setWorkspaceId(data);
}

    if (error) {
      console.error('Workspace setup failed:', error.message);
      alert('Could not load your business workspace: ' + error.message);
    }

    setWorkspaceLoading(false);
  };

  setupWorkspace();
}, [session]);
  const [showInvoiceForm, setShowInvoiceForm] = useState(false);
  const [showCustomerManager, setShowCustomerManager] = useState(false);
  const [showDataMigration, setShowDataMigration] = useState(false);
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);
  const [invoiceToEdit, setInvoiceToEdit] = useState<Invoice | null>(null);
  const [showPaymentForm, setShowPaymentForm] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  const [customers, setCustomers] = useState<Customer[]>([]);
const [invoices, setInvoices] = useState<Invoice[]>([]);
useEffect(() => {
  if (!workspaceId) return;

  const loadData = async () => {
    const { data: customerData, error: customerError } = await supabase
      .from('customers')
      .select('*')
      .eq('business_id', workspaceId);

    if (customerError) {
      console.error('Could not load customers:', customerError.message);
      return;
    }

    setCustomers(
      (customerData || []).map((customer) => ({
        id: customer.id,
        name: customer.name,
        phone: customer.phone || '',
        email: customer.email || '',
        address: customer.address || '',
      }))
    );

    const { data: invoiceData, error: invoiceError } = await supabase
  .from('invoices')
  .select(`
    *,
    customers ( name ),
    invoice_items ( description, quantity, unit_price ),
    payments ( id, amount, payment_date, method )
  `)
  .eq('business_id', workspaceId);

if (invoiceError) {
  console.error('Could not load invoices:', invoiceError.message);
  return;
}

const typedInvoices = (invoiceData || []) as unknown as SupabaseInvoice[];

setInvoices(
  typedInvoices.map((invoice) => ({
    id: invoice.invoice_number,
    customer: invoice.customers?.name || '',
    date: invoice.invoice_date,
    dueDate: invoice.due_date,
    items: (invoice.invoice_items || []).map((item) => ({
      description: item.description,
      quantity: Number(item.quantity),
      price: Number(item.unit_price),
    })),
    payments: (invoice.payments || []).map((payment) => ({
      id: payment.id,
      amount: Number(payment.amount),
      date: payment.payment_date,
      method: payment.method || '',
    })),
    amount: (invoice.invoice_items || []).reduce(
      (sum, item) =>
        sum + Number(item.quantity) * Number(item.unit_price),
      0
    ),
    status: invoice.status,
  }))
);
  };

  loadData();
}, [workspaceId]);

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

  
const handleSaveInvoice = async (invoice: Invoice) => {
  if (!workspaceId) {
    alert('Business workspace is not ready.');
    return;
  }

  const selectedCustomer = customers.find(
    (customer) => customer.name === invoice.customer
  );

  if (!selectedCustomer) {
    alert('Please select a valid customer.');
    return;
  }

  const invoiceItems = invoice.items.map((item) => ({
    description: item.description,
    quantity: item.quantity,
    unit_price: item.price,
  }));

  const { data, error } = await supabase.rpc('save_invoice', {
    p_business_id: workspaceId,
    p_invoice_number: invoice.id,
    p_customer_id: selectedCustomer.id,
    p_invoice_date: invoice.date,
    p_due_date: invoice.dueDate,
    p_items: invoiceItems,
  });

  if (error) {
    console.error('Invoice save failed:', error.message);
    alert('Could not save invoice: ' + error.message);
    return;
  }

  const { data: savedInvoice, error: loadError } = await supabase
    .from('invoices')
    .select(`
      *,
      customers ( name ),
      invoice_items ( description, quantity, unit_price ),
      payments ( id, amount, payment_date, method )
    `)
    .eq('id', data)
    .eq('business_id', workspaceId)
    .single();

  if (loadError) {
    console.error('Invoice reload failed:', loadError.message);
    alert('Invoice saved, but could not refresh its details. Please refresh the page.');
    return;
  }

  const typedSavedInvoice = savedInvoice as unknown as SupabaseInvoice;

  const updatedInvoice: Invoice = {
    id: typedSavedInvoice.invoice_number,
    customer: typedSavedInvoice.customers?.name || '',
    date: typedSavedInvoice.invoice_date,
    dueDate: typedSavedInvoice.due_date,
    items: (typedSavedInvoice.invoice_items || []).map((item) => ({
      description: item.description,
      quantity: Number(item.quantity),
      price: Number(item.unit_price),
    })),
    payments: (typedSavedInvoice.payments || []).map((payment) => ({
      id: payment.id,
      amount: Number(payment.amount),
      date: payment.payment_date,
      method: payment.method || '',
    })),
    amount: (typedSavedInvoice.invoice_items || []).reduce(
      (sum, item) =>
        sum + Number(item.quantity) * Number(item.unit_price),
      0
    ),
    status: savedInvoice.status,
  };

  setInvoices((previous) =>
    invoiceToEdit
      ? previous.map((item) =>
          item.id === updatedInvoice.id ? updatedInvoice : item
        )
      : [...previous, updatedInvoice]
  );

  if (invoiceToEdit) {
    setSelectedInvoice(updatedInvoice);
  }

  closeInvoiceForm();
};


  const handleSaveCustomer = async (customer: Customer) => {
  if (!workspaceId) {
    alert('Business workspace is not ready.');
    return;
  }

  const customerData = {
    business_id: workspaceId,
    name: customer.name,
    phone: customer.phone || null,
    email: customer.email || null,
    address: customer.address || null,
  };

  const existingCustomer = customers.some(
    (item) => item.id === customer.id
  );

  const { data, error } = existingCustomer
    ? await supabase
        .from('customers')
        .update(customerData)
        .eq('id', customer.id)
        .eq('business_id', workspaceId)
        .select()
        .single()
    : await supabase
        .from('customers')
        .insert(customerData)
        .select()
        .single();

  if (error) {
    console.error('Customer save failed:', error.message);
    alert('Could not save customer: ' + error.message);
    return;
  }

  const savedCustomer: Customer = {
    id: data.id,
    name: data.name,
    phone: data.phone || '',
    email: data.email || '',
    address: data.address || '',
  };

  setCustomers((previous) =>
    existingCustomer
      ? previous.map((item) =>
          item.id === savedCustomer.id ? savedCustomer : item
        )
      : [...previous, savedCustomer]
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

  const handleDeleteCustomer = async (id: string) => {
  if (!workspaceId) {
    alert('Business workspace is not ready.');
    return;
  }

  const { error } = await supabase
    .from('customers')
    .delete()
    .eq('id', id)
    .eq('business_id', workspaceId);

  if (error) {
    console.error('Customer deletion failed:', error.message);
    alert('Could not delete customer: ' + error.message);
    return;
  }

  setCustomers((previous) =>
    previous.filter((customer) => customer.id !== id)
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

    if (authLoading || workspaceLoading) {
  return (
    <div className="auth-page">
      {authLoading ? 'Loading Billwise...' : 'Setting up your business workspace...'}
    </div>
  );
}

  if (!session) {
    return <Auth onAuthSuccess={() => {}} />;
  }

  if (showDataMigration) {
  return (
    <DataMigration
      onBack={() => setShowDataMigration(false)}
    />
  );
}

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
            <button
  onClick={async () => {
    const { error } = await supabase.auth.signOut();

    if (error) {
      alert(error.message);
    }
  }}
>
  Sign Out
</button>
          </aside>

          <main className="main-content">
            <header className="topbar">
  <h1>Dashboard</h1>

  <div>
    <button onClick={() => setShowDataMigration(true)}>
      Import Existing Data
    </button>

    <button onClick={() => openInvoiceForm()}>
      Create Invoice
    </button>
  </div>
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
