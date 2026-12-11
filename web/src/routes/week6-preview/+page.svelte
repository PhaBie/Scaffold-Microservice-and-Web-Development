<script lang="ts">
    import ResourceList from "../../lib/week6/ResourceList.svelte";
    import type { Resource } from "../week6/resource";
    const items: Resource[] = [
        { id: "r-001", code: "E-USB-C", name: "USB-C Adapter", isActive: true },
        { id: "r-002", code: "E-HDMI", name: "HDMI Cable", isActive: true },
        { id: "r-003", code: "E-OLD", name: "Legacy Charger", isActive: false },
    ];
</script>

<ResourceList {items} emptyText="ไม่มีรายการสินค้า" />
