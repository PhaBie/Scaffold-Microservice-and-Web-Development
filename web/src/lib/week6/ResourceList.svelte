<script lang="ts">
    import type { Resource } from "../../routes/week6/resource";
    type Props = { items: Resource[]; emptyText?: string };
    let { items, emptyText = "ไม่พบรายการ" }: Props = $props();
</script>

{#if items.length === 0}
    <p>{emptyText}</p>
{:else}
    <ul>
        {#each items as item (item.id)}
            <li>
                {item.code} — {item.name} — {item.isActive
                    ? "พร้อมใช้งาน"
                    : "ไม่พร้อมใช้งาน"}
            </li>
        {/each}
    </ul>
{/if}
