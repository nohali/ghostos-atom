export const Serializer = {
  pack(payload: string): string {
    return JSON.stringify({
      _v: "5.6.0",
      _t: Date.now(),
      payload
    });
  },
  
  unpack(data: string): string {
    try {
      const parsed = JSON.parse(data);
      if (parsed && typeof parsed === 'object' && '_v' in parsed && 'payload' in parsed) {
        return parsed.payload;
      }
      return data; // Fallback for un-enveloped data
    } catch (e) {
      return data; // Fallback for non-JSON data
    }
  }
};
