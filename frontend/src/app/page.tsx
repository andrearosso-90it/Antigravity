"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Button } from "@/components/ui/button"
import { Slider } from "@/components/ui/slider"
import { Separator } from "@/components/ui/separator"
import { Badge } from "@/components/ui/badge"
import { Loader2, Home, Calculator, DollarSign } from "lucide-react"

interface Comp {
  id: string
  address: string
  price: number
  sqft: number
  beds: number
  baths: number
  description: string
  similarity_score: number
  adjustment_factors: string[]
  adjusted_price: number
  weight: number // 0-100
}

interface ValuationResponse {
  estimated_value: number
  base_price: number
  comps: Comp[]
}

export default function Dashboard() {
  const [loading, setLoading] = useState(false)
  const [valuation, setValuation] = useState<ValuationResponse | null>(null)

  // Form State
  const [address, setAddress] = useState("Target Property")
  const [sqft, setSqft] = useState(2100)
  const [beds, setBeds] = useState(3)
  const [baths, setBaths] = useState(2.5)
  const [description, setDescription] = useState("Modern family home with open floor plan and renovated kitchen.")

  const handleValuate = async () => {
    setLoading(true)
    try {
      const res = await fetch("/valuate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          address,
          sqft,
          beds,
          baths,
          description
        })
      })
      const data = await res.json()

      // Initialize weights to 50% (or based on similarity if we wanted)
      // For now, let's default to 100% weight for all to start, or normalized?
      // Let's set default weight to 50 for the slider (0-100)
      const compsWithWeights = data.comps.map((c: any) => ({
        ...c,
        weight: 50
      }))

      setValuation({ ...data, comps: compsWithWeights })
    } catch (error) {
      console.error("Valuation failed", error)
    } finally {
      setLoading(false)
    }
  }

  // Recalculate value when weights change
  useEffect(() => {
    if (!valuation) return

    let totalWeight = 0
    let weightedSum = 0

    valuation.comps.forEach(comp => {
      const w = comp.weight / 100 // Normalize to 0-1
      weightedSum += comp.adjusted_price * w
      totalWeight += w
    })

    const newEstimate = totalWeight > 0 ? weightedSum / totalWeight : 0

    // Only update the estimated value, keep base_price and comps as is
    // We need to update state without triggering infinite loop
    // Actually, we can just calculate this on render or have a separate derived state
    // But let's update the valuation object for simplicity in rendering

    // Better: Derived state for display
  }, [valuation?.comps])

  const updateWeight = (index: number, newWeight: number[]) => {
    if (!valuation) return
    const newComps = [...valuation.comps]
    newComps[index].weight = newWeight[0]
    setValuation({ ...valuation, comps: newComps })
  }

  const calculateDerivedValue = () => {
    if (!valuation) return 0
    let totalWeight = 0
    let weightedSum = 0

    valuation.comps.forEach(comp => {
      const w = comp.weight // 0-100
      weightedSum += comp.adjusted_price * w
      totalWeight += w
    })

    return totalWeight > 0 ? weightedSum / totalWeight : 0
  }

  const currentEstimate = calculateDerivedValue()

  return (
    <div className="min-h-screen bg-slate-50 p-8 font-sans">
      <header className="mb-8 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Calculator className="h-8 w-8 text-blue-600" />
          <h1 className="text-2xl font-bold text-slate-900">VaaS <span className="text-slate-500 font-light">Glass Box Engine</span></h1>
        </div>
      </header>

      <div className="grid grid-cols-12 gap-6">
        {/* LEFT PANEL: INPUT */}
        <div className="col-span-3">
          <Card className="border-slate-200 shadow-sm">
            <CardHeader className="bg-slate-100/50 pb-4">
              <CardTitle className="text-lg">Target Property</CardTitle>
              <CardDescription>Enter details to find comps</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 pt-6">
              <div className="space-y-2">
                <Label>Address</Label>
                <Input value={address} onChange={(e) => setAddress(e.target.value)} />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Sqft</Label>
                  <Input type="number" value={sqft} onChange={(e) => setSqft(Number(e.target.value))} />
                </div>
                <div className="space-y-2">
                  <Label>Beds</Label>
                  <Input type="number" value={beds} onChange={(e) => setBeds(Number(e.target.value))} />
                </div>
              </div>
              <div className="space-y-2">
                <Label>Description</Label>
                <textarea
                  className="flex min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </div>
              <Button onClick={handleValuate} className="w-full bg-blue-600 hover:bg-blue-700" disabled={loading}>
                {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : "Run Valuation"}
              </Button>
            </CardContent>
          </Card>
        </div>

        {/* CENTER PANEL: COMPS WORKBENCH */}
        <div className="col-span-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold text-slate-800">Comparable Properties</h2>
            <Badge variant="outline" className="bg-white">Top 5 Matches</Badge>
          </div>

          {!valuation && (
            <div className="flex h-64 items-center justify-center rounded-lg border-2 border-dashed border-slate-200 bg-slate-50/50">
              <p className="text-slate-400">Run a valuation to see comps</p>
            </div>
          )}

          {valuation?.comps.map((comp, i) => (
            <Card key={comp.id} className="overflow-hidden border-slate-200 transition-all hover:shadow-md">
              <div className="flex">
                <div className="w-2 bg-blue-500/20" style={{ opacity: comp.weight / 100 }} />
                <div className="flex-1 p-4">
                  <div className="mb-2 flex items-start justify-between">
                    <div>
                      <h3 className="font-medium text-slate-900">{comp.address}</h3>
                      <p className="text-xs text-slate-500 truncate max-w-[300px]">{comp.description}</p>
                    </div>
                    <div className="text-right">
                      <div className="font-mono font-bold text-slate-700">
                        ${comp.adjusted_price.toLocaleString()}
                      </div>
                      <div className="text-xs text-slate-400">Adjusted Price</div>
                    </div>
                  </div>

                  <Separator className="my-3" />

                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div className="space-y-1">
                      <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Adjustments</p>
                      <ul className="space-y-1">
                        {comp.adjustment_factors.map((adj, idx) => (
                          <li key={idx} className="text-xs text-slate-600 bg-slate-100 px-2 py-1 rounded">
                            {adj}
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <Label className="text-xs text-slate-500">Influence Weight</Label>
                        <span className="text-xs font-bold text-blue-600">{comp.weight}%</span>
                      </div>
                      <Slider
                        value={[comp.weight]}
                        max={100}
                        step={1}
                        onValueChange={(val) => updateWeight(i, val)}
                        className="py-2"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </Card>
          ))}
        </div>

        {/* RIGHT PANEL: OUTPUT */}
        <div className="col-span-3">
          <Card className="sticky top-8 border-blue-200 bg-blue-50/50 shadow-sm">
            <CardHeader>
              <CardTitle className="text-blue-900">Estimated Value</CardTitle>
              <CardDescription className="text-blue-700/80">Dynamic "Glass Box" Calculation</CardDescription>
            </CardHeader>
            <CardContent>
              {valuation ? (
                <div className="space-y-6">
                  <div>
                    <div className="text-4xl font-bold text-blue-700 tracking-tight">
                      ${currentEstimate.toLocaleString(undefined, { maximumFractionDigits: 0 })}
                    </div>
                    <p className="text-sm text-blue-600/80 mt-1">Weighted Average</p>
                  </div>

                  <Separator className="bg-blue-200" />

                  <div className="space-y-2 text-sm text-blue-800">
                    <div className="flex justify-between">
                      <span>Baseline (Unweighted)</span>
                      <span>${valuation.base_price.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between font-medium">
                      <span>Active Comps</span>
                      <span>{valuation.comps.filter(c => c.weight > 0).length}</span>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="py-8 text-center text-blue-400/60">
                  <DollarSign className="mx-auto mb-2 h-12 w-12 opacity-20" />
                  <p>Waiting for input...</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
