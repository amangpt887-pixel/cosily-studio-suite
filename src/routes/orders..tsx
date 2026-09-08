
function OrderEditor({ order, onDone }: { order: Order; onDone: () => void }) {
  const db = useDB();
  const [orderNumber, setOrderNumber] = useState(order.orderNumber);
  const [orderDate, setOrderDate] = useState(order.orderDate);
  const [deliveryDate, setDeliveryDate] = useState(order.deliveryDate);
  const [notes, setNotes] = useState(order.notes);
  const [photo, setPhoto] = useState<string | undefined>(order.photo);
  const [price, setPrice] = useState(String(order.price ?? 0));
  const [advance, setAdvance] = useState(String(order.advance ?? 0));

  const balance = Math.max(0, (Number(price) || 0) - (Number(advance) || 0));

  function save() {
    setDB((d) => ({
      ...d,
      orders: d.orders.map((o) =>
        o.id === order.id
          ? {
              ...o,
              orderNumber: orderNumber.trim() || o.orderNumber,
              orderDate,
              deliveryDate,
              notes,
              ...(photo ? { photo } : {}),
              price: Number(price) || 0,
              advance: Number(advance) || 0,
            }
          : o,
      ),
    }));
    toast.success("Order updated");
    onDone();
  }

  return (
    <div className="card-soft p-5">
      <h2 className="mb-4 text-lg font-semibold">Edit order</h2>
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField label="Order Number" value={orderNumber} onChange={setOrderNumber} />
        <TextField label="Order Date" value={orderDate} onChange={setOrderDate} type="date" />
        <TextField
          label="Delivery Date"
          value={deliveryDate}
          onChange={setDeliveryDate}
          type="date"
        />
        <Field label="Design / Picture">
          <div className="flex flex-wrap items-center gap-4">
            {photo ? (
              <img src={photo} alt="Design" className="h-20 w-20 rounded-xl object-cover" />
            ) : null}
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-border px-4 py-2.5 text-sm font-medium hover:bg-accent/40">
              <ImagePlus className="h-4 w-4" />
              {photo ? "Change photo" : "Upload photo"}
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (file) setPhoto(await fileToDataUrl(file));
                }}
              />
            </label>
          </div>
        </Field>
        <div className="sm:col-span-2">
          <Field label="Dress details / Notes">
            <Textarea
              rows={3}
              className="rounded-xl"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </Field>
        </div>
        <TextField label="Price" value={price} onChange={setPrice} inputMode="decimal" />
        <TextField label="Advance Paid" value={advance} onChange={setAdvance} inputMode="decimal" />
        <Field label="Balance">
          <Input
            readOnly
            value={money(balance, db.settings.currency)}
            className="h-11 rounded-xl bg-muted"
          />
        </Field>
      </div>
      <div className="mt-5 flex gap-3">
        <Button className="h-11 rounded-xl px-8" onClick={save}>
          Save changes
        </Button>
        <Button variant="outline" className="h-11 rounded-xl" onClick={onDone}>
          Cancel
        </Button>
      </div>
    </div>
  );
}
