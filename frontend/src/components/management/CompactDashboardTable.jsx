import { Children, Fragment, cloneElement, isValidElement, useState } from "react";
import { Eye } from "lucide-react";
import ManagementModal from "./ManagementModal";
import useDashboardLanguage from "../../hooks/useDashboardLanguage";
import { dashboardColumns } from "../../utils/dashboardTableRules.mjs";
import { dashboardText } from "../../utils/dashboardText.mjs";

function flatten(children) {
    return Children.toArray(children).flatMap(child =>
        isValidElement(child) && child.type === Fragment ? flatten(child.props.children) : [child]);
}
function textOf(node) {
    if (typeof node === "string" || typeof node === "number") return String(node);
    if (isValidElement(node)) return flatten(node.props.children).map(textOf).join(" ").trim();
    return "";
}
function isEyeButton(node) {
    return isValidElement(node) && node.type === "button" && flatten(node.props.children).some(child =>
        isValidElement(child) && /^(?:Lucide)?Eye(?:Icon)?$/.test(child.type?.displayName ?? child.type?.name ?? ""));
}
// Preserve every existing action; move only the original view button into
// the summary dialog, where it can open the application's full record view.
function replaceEye(nodes, replacement, found) {
    return flatten(nodes).map(node => {
        if (!isValidElement(node)) return node;
        if (!found.current && isEyeButton(node)) {
            found.current = node;
            return replacement(node);
        }
        if (typeof node.type === "string" && node.props.children && node.type !== "button") {
            return cloneElement(node, {}, replaceEye(node.props.children,replacement,found));
        }
        return node;
    });
}

export default function CompactDashboardTable({ children, primaryColumns, ...props }) {
    const language = useDashboardLanguage();
    const ar = language === "ar";
    const [selected, setSelected] = useState(null);
    const parts = flatten(children);
    const head = parts.find(node=>node.type==="thead");
    const body = parts.find(node=>node.type==="tbody");
    const headerRows = flatten(head?.props.children);
    const headers = flatten(headerRows[0]?.props.children);
    const rows = flatten(body?.props.children);
    // Summary/comparison tables and unexpected structures remain untouched.
    if (!head || !body || headerRows.length!==1 || !headers.length ||
        headers.some(h=>h.type!=="th") || rows.some(r=>r.type!=="tr")) {
        return <table {...props}>{children}</table>;
    }
    const labels = headers.map(h=>dashboardText(language,textOf(h)));
    const {visible,action} = dashboardColumns(labels,primaryColumns);
    const visibleCount = visible.length+1;
    const detailsLabel = ar ? "عرض التفاصيل" : "View details";
    const renderedRows = rows.map((row,index)=>{
        const cells = flatten(row.props.children);
        if(cells.length===1 && cells[0].props.colSpan) {
            return cloneElement(row,{},cloneElement(cells[0],{colSpan:visibleCount}));
        }
        if(cells.length!==headers.length || cells.some(c=>c.type!=="td")) return row;
        const found={current:null};
        const detail = {cells,labels,action,original:null};
        const open = original => {
            setSelected({...detail,original:original??null});
        };
        const eye = (original=null) => <button key="yt-details" type="button" className="management-action yt-compact-eye"
            title={detailsLabel} aria-label={detailsLabel}
            disabled={original?.props.disabled} onClick={()=>open(original)}><Eye size={16}/></button>;
        let actionsContent = action<0 ? [] : replaceEye(cells[action].props.children,eye,found);
        if(!found.current) actionsContent=[eye(),...actionsContent];
        const key = row.key ?? index;
        return cloneElement(row,{key},
            ...visible.map(i=>cloneElement(cells[i],{key:i})),
            <td key="actions" className="yt-compact-action-cell"><div className="yt-compact-actions">{actionsContent}</div></td>);
    });
    return <>
        <table {...props} className={`${props.className??""} yt-compact-dashboard-table`}>
            {parts.map((part,index)=>part===head?cloneElement(head,{key:index},cloneElement(headerRows[0],{},
                ...visible.map(i=>cloneElement(headers[i],{key:i},labels[i])),
                <th key="actions" scope="col">{ar?"الإجراءات":"Actions"}</th>))
                :part===body?cloneElement(body,{key:index},renderedRows):cloneElement(part,{key:index}))}
        </table>
        {selected&&<ManagementModal title={detailsLabel} language={language} onClose={()=>setSelected(null)}>
            <div className="modal-body"><dl className="yt-dashboard-detail-grid">
                {selected.cells.map((cell,i)=>i===selected.action?null:<div key={i}>
                    <dt>{selected.labels[i]}</dt><dd>{cell.props.children}</dd>
                </div>)}
            </dl></div>
            <div className="modal-footer">
                {selected.original&&<button type="button" className="management-btn-primary"
                    disabled={selected.original.props.disabled} onClick={event=>{
                        const original=selected.original;
                        setSelected(null);
                        original.props.onClick?.(event);
                    }}>{ar?"فتح السجل الكامل":"Open full record"}</button>}
                <button type="button" className="management-btn-secondary" onClick={()=>setSelected(null)}>{ar?"إغلاق":"Close"}</button>
            </div>
        </ManagementModal>}
    </>;
}
